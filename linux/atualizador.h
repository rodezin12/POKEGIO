// Atualização da janela nativa. Incluído por pokegio.c.
// "run" (instalação por usuário) atualiza sem perguntar. DEB e RPM pedem a senha do sistema.
// A pasta portátil do TAR.GZ não é alterada.
#include <libsoup/soup.h>
#include <glib/gstdio.h>

#ifndef NATIVE_VERSION
#define NATIVE_VERSION "0.0.0"
#endif
#ifndef UPDATE_CHANNEL
#define UPDATE_CHANNEL "https://raw.githubusercontent.com/rodezin12/POKEGIO/native-channel/native.properties"
#define UPDATE_RELEASES "https://github.com/rodezin12/POKEGIO/releases/download/native-v"
#endif

static GMutex update_lock;
static gchar *update_file, *update_sha;
static const char *update_kind;

static const char *install_kind(void) {
    gchar *exe = g_file_read_link("/proc/self/exe", NULL);
    gchar *user = g_build_filename(g_get_user_data_dir(), "pokegio", "app", "POKEGIO", NULL);
    const char *kind = NULL;
    if (!g_strcmp0(exe, user)) kind = "run";
    else if (!g_strcmp0(exe, "/usr/bin/pokegio"))
        kind = g_file_test("/var/lib/dpkg/info/pokegio.list", G_FILE_TEST_EXISTS) ? "deb" : "rpm";
    g_free(exe);
    g_free(user);
    return kind;
}

static GBytes *download(SoupSession *session, const char *url, gsize limit) {
    SoupMessage *msg = soup_message_new("GET", url);
    if (!msg) return NULL;
    GByteArray *data = g_byte_array_new();
    GInputStream *in = soup_session_send(session, msg, NULL, NULL);
    gboolean ok = in && soup_message_get_status(msg) == 200;
#ifndef UPDATE_ALLOW_HTTP
    // Vale também para o destino depois dos redirecionamentos.
    ok = ok && !g_strcmp0(g_uri_get_scheme(soup_message_get_uri(msg)), "https");
#endif
    while (ok) {
        guint8 block[65536];
        gssize n = g_input_stream_read(in, block, sizeof block, NULL, NULL);
        if (n == 0) break;
        if (n < 0 || data->len + (gsize)n > limit) ok = FALSE;
        else g_byte_array_append(data, block, n);
    }
    g_clear_object(&in);
    g_object_unref(msg);
    if (!ok) {
        g_byte_array_unref(data);
        return NULL;
    }
    return g_byte_array_free_to_bytes(data);
}

static gboolean parse_version(const char *s, int v[3]) {
    char rest;
    return s && sscanf(s, "%d.%d.%d%c", &v[0], &v[1], &v[2], &rest) == 3 &&
           v[0] >= 0 && v[1] >= 0 && v[2] >= 0;
}

static gboolean is_newer(const char *remote) {
    int a[3], b[3];
    if (!parse_version(remote, a) || !parse_version(NATIVE_VERSION, b)) return FALSE;
    for (int i = 0; i < 3; i++)
        if (a[i] != b[i]) return a[i] > b[i];
    return FALSE;
}

static gboolean matches(GBytes *bytes, const char *sha) {
    gchar *got = g_compute_checksum_for_bytes(G_CHECKSUM_SHA256, bytes);
    gboolean ok = !g_strcmp0(got, sha);
    g_free(got);
    return ok;
}

static gpointer check_update(gpointer data) {
    SoupSession *session = soup_session_new_with_options("timeout", 30, "user-agent", "POKEGIO", NULL);
    GBytes *manifest = download(session, UPDATE_CHANNEL, 8192);
    GKeyFile *keys = g_key_file_new();
    gchar *version = NULL, *sha = NULL, *protocol = NULL;
    if (manifest && g_key_file_load_from_data(keys, g_bytes_get_data(manifest, NULL),
                                              g_bytes_get_size(manifest), G_KEY_FILE_NONE, NULL)) {
        gchar *size_key = g_strconcat(update_kind, ".size", NULL);
        gchar *sha_key = g_strconcat(update_kind, ".sha256", NULL);
        protocol = g_key_file_get_string(keys, "native", "protocol", NULL);
        version = g_key_file_get_string(keys, "native", "version", NULL);
        sha = g_key_file_get_string(keys, "native", sha_key, NULL);
        gint64 size = g_key_file_get_int64(keys, "native", size_key, NULL);
        g_free(size_key);
        g_free(sha_key);
        if (!g_strcmp0(protocol, "1") && sha && is_newer(version) && size > 0 && size <= 60000000) {
            gchar *dir = g_build_filename(g_get_user_cache_dir(), "pokegio", "update", NULL);
            gchar *name = g_strdup_printf("POKEGIO-%s.%s", version, update_kind);
            gchar *path = g_build_filename(dir, name, NULL);
            gchar *url = g_strdup_printf(UPDATE_RELEASES "%s/POKEGIO-Linux-x86_64.%s", version, update_kind);
            GBytes *bytes = download(session, url, size);
            if (bytes && g_bytes_get_size(bytes) == (gsize)size && matches(bytes, sha) &&
                !g_mkdir_with_parents(dir, 0700) &&
                g_file_set_contents(path, g_bytes_get_data(bytes, NULL), size, NULL)) {
                g_mutex_lock(&update_lock);
                update_file = g_strdup(path);
                update_sha = g_strdup(sha);
                g_mutex_unlock(&update_lock);
                g_print("Atualização %s pronta. Será instalada ao fechar.\n", version);
            }
            if (bytes) g_bytes_unref(bytes);
            g_free(url);
            g_free(path);
            g_free(name);
            g_free(dir);
        }
    }
    g_free(protocol);
    g_free(version);
    g_free(sha);
    g_key_file_unref(keys);
    if (manifest) g_bytes_unref(manifest);
    g_object_unref(session);
    return NULL;
}

G_GNUC_UNUSED static void start_update_check(void) {
    update_kind = install_kind();
    if (update_kind) g_thread_unref(g_thread_new("atualizador", check_update, NULL));
}

// Chamado depois de fechar a janela e liberar o nome da aplicação.
static void apply_update(void) {
    g_mutex_lock(&update_lock);
    gchar *file = g_strdup(update_file), *sha = g_strdup(update_sha);
    g_mutex_unlock(&update_lock);
    gchar *content = NULL;
    gsize size = 0;
    if (file && g_file_get_contents(file, &content, &size, NULL)) {
        GBytes *bytes = g_bytes_new_static(content, size);
        if (matches(bytes, sha)) {
            const char *run[] = {"/bin/sh", file, "--silencioso", NULL};
            const char *deb[] = {"pkexec", "/usr/bin/apt-get", "install", "-y", file, NULL};
            const char *rpm[] = {"pkexec", "/usr/bin/dnf", "install", "-y", file, NULL};
            const char **argv = !g_strcmp0(update_kind, "run") ? run :
                                !g_strcmp0(update_kind, "deb") ? deb : rpm;
            GError *error = NULL;
            // Aguarda o fim: o pkexec recusa pedidos de um processo que já saiu.
            if (!g_spawn_sync(NULL, (gchar **)argv, NULL, G_SPAWN_SEARCH_PATH, NULL, NULL,
                              NULL, NULL, NULL, &error)) {
                g_printerr("Atualizador: %s\n", error->message);
                g_error_free(error);
            }
        }
        g_bytes_unref(bytes);
    }
    g_free(content);
    g_free(file);
    g_free(sha);
}
