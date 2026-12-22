// Compilado apenas no teste. Usa a mesma origem, os mesmos controles e os mesmos recursos.
static gchar *probe;
static gboolean sample(gpointer data);
static void finish_test(gboolean success) {
    result = success ? 0 : 1;
    quit_window(main_window, NULL, NULL);
}
static gboolean deadline(gpointer data) {
    g_printerr("Tempo esgotado na verificação da janela\n");
    finish_test(FALSE);
    return G_SOURCE_REMOVE;
}
static void received(GObject *object, GAsyncResult *res, gpointer data) {
    GError *error = NULL;
    JSCValue *v = webkit_web_view_evaluate_javascript_finish(WEBKIT_WEB_VIEW(object), res, &error);
    if (!v) {
        g_printerr("WebKit: %s\n", error->message);
        g_error_free(error);
        finish_test(FALSE);
        return;
    }
    gchar *msg = jsc_value_to_string(v);
    g_object_unref(v);
    static gchar *last;
    if (g_strcmp0(last, msg)) {
        g_print("%s\n", msg);
        g_free(last);
        last = g_strdup(msg);
    }
    if (g_str_has_prefix(msg, "ERROR")) {
        finish_test(FALSE);
    } else if (g_str_has_prefix(msg, "OK")) {
        gtk_button_clicked(GTK_BUTTON(minimize_button));
        g_assert(gtk_widget_get_visible(bubble) && !gtk_widget_get_visible(main_window));
        restore();
        g_assert(!gtk_widget_get_visible(bubble) && gtk_widget_get_visible(main_window));
        gtk_button_clicked(GTK_BUTTON(pin));
        g_assert(g_file_test(settings_path, G_FILE_TEST_IS_REGULAR));
        g_print("OK janela, recolher, restaurar e preferências\n");
        finish_test(TRUE);
    } else {
        if (g_str_has_prefix(msg, "COMPACT")) gtk_window_resize(GTK_WINDOW(main_window), 362, 490);
        g_timeout_add(300, sample, NULL);
    }
    g_free(msg);
}
static gboolean sample(gpointer data) {
    webkit_web_view_evaluate_javascript(view, probe, -1, NULL, NULL, NULL, received, NULL);
    return G_SOURCE_REMOVE;
}
static void check_mini(int side, gboolean alpha) {
    cairo_surface_t *surface = cairo_image_surface_create(CAIRO_FORMAT_ARGB32, side, side);
    cairo_t *cr = cairo_create(surface);
    cairo_scale(cr, side/56.0, side/56.0);
    paint_icon(cr, 56, alpha);
    g_assert_cmpint(cairo_status(cr), ==, CAIRO_STATUS_SUCCESS);
    cairo_destroy(cr);
    cairo_surface_flush(surface);
    unsigned char *pixels = cairo_image_surface_get_data(surface);
    int stride = cairo_image_surface_get_stride(surface), soft = 0, white = 0;
    for (int y = 0; y < side; y++) {
        guint32 *row = (guint32 *)(pixels + y*stride);
        for (int x = 0; x < side; x++) {
            guint32 p = row[x], a = p >> 24;
            if (a && a < 255) soft++;
            if (((p >> 16) & 255) > 200 && ((p >> 8) & 255) > 200 && (p & 255) > 200) white++;
            if (x == 0 && y == 0) g_assert_cmpuint(a, ==, alpha ? 0 : 255);
            if (x == side/2 && y == side/2) g_assert_cmpuint(a, ==, 255);
        }
    }
    g_assert_cmpint(white, >, side*side/25);
    if (alpha) g_assert_cmpint(soft, >, side/2);
    g_print("OK mini %d px, alfa %d, borda suave %d, logo %d\n", side, alpha, soft, white);
    cairo_surface_destroy(surface);
}
static void start_smoke_test(void) {
    check_mini(56, TRUE);
    check_mini(112, TRUE);
    check_mini(56, FALSE);
    gtk_range_set_value(GTK_RANGE(opacity_scale), 55);
    g_assert_cmpfloat_with_epsilon(gtk_widget_get_opacity(main_window), 0.55, 0.005);
    g_assert_cmpint(g_key_file_get_integer(settings, "janela", "opacidade", NULL), ==, 55);
    opacity_reset(NULL, NULL);
    g_assert_cmpfloat(gtk_widget_get_opacity(main_window), ==, 1.0);
    g_print("OK opacidade e restauração\n");
    gchar *script = NULL;
    g_assert(g_file_get_contents("linux/smoke.js", &script, NULL, NULL));
    probe = g_strdup_printf("(()=>{const offline=%s;\n%s\n})()",
        g_getenv("TEST_OFFLINE") ? "true" : "false", script);
    g_free(script);
    g_timeout_add(800, sample, NULL);
    g_timeout_add_seconds(65, deadline, NULL);
}
