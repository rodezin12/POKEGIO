// Interface nativa para o guia compartilhado do POKEGIO.
#include <gtk/gtk.h>
#include <webkit2/webkit2.h>
#include <string.h>
#include <glib/gstdio.h>

#define PAGE "pokegio://guia/index.html"
#define RES "/br/com/pokegio/"
#include "atualizador.h"
static GtkWidget *main_window, *bubble, *pin, *minimize_button;
static WebKitWebView *view;
static GdkPixbuf *logo;
static gboolean dragging;
static gint start_x, start_y;
static gchar *settings_path;
static GKeyFile *settings;
static int result;

static void request_page(WebKitURISchemeRequest *request, gpointer data) {
    const char *uri = webkit_uri_scheme_request_get_uri(request);
    if (!g_str_has_prefix(uri, PAGE) || !strchr("#?", uri[strlen(PAGE)])) {
        GError *err = g_error_new_literal(G_IO_ERROR, G_IO_ERROR_NOT_FOUND, "Página ausente");
        webkit_uri_scheme_request_finish_error(request, err);
        g_error_free(err);
        return;
    }
    GBytes *bytes = g_resources_lookup_data(RES "index.html", 0, NULL);
    GInputStream *stream = g_memory_input_stream_new_from_bytes(bytes);
    webkit_uri_scheme_request_finish(request, stream, g_bytes_get_size(bytes), "text/html; charset=utf-8");
    g_object_unref(stream);
    g_bytes_unref(bytes);
}

static gboolean navigation(WebKitWebView *web, WebKitPolicyDecision *decision,
                           WebKitPolicyDecisionType type, gpointer data) {
    if (type == WEBKIT_POLICY_DECISION_TYPE_NAVIGATION_ACTION) {
        WebKitNavigationAction *action = webkit_navigation_policy_decision_get_navigation_action(
            WEBKIT_NAVIGATION_POLICY_DECISION(decision));
        const char *uri = webkit_uri_request_get_uri(webkit_navigation_action_get_request(action));
        if (g_str_has_prefix(uri, PAGE) && strchr("#?", uri[strlen(PAGE)])) return FALSE;
    } else if (type != WEBKIT_POLICY_DECISION_TYPE_NEW_WINDOW_ACTION) {
        return FALSE;
    }
    webkit_policy_decision_ignore(decision);
    return TRUE;
}

static gboolean deny_permission(WebKitWebView *web, WebKitPermissionRequest *req, gpointer data) {
    webkit_permission_request_deny(req);
    return TRUE;
}

static WebKitWebView *create_guide(void) {
    gchar *storage = g_build_filename(g_get_user_data_dir(), "pokegio", "web", NULL);
    gchar *cache = g_build_filename(g_get_user_cache_dir(), "pokegio", NULL);
    WebKitWebsiteDataManager *manager = webkit_website_data_manager_new(
        "base-data-directory", storage, "base-cache-directory", cache, NULL);
    g_free(storage);
    g_free(cache);
    WebKitWebContext *context = webkit_web_context_new_with_website_data_manager(manager);
#ifdef TEST_GUI
    if (g_getenv("TEST_OFFLINE")) {
        WebKitNetworkProxySettings *proxy = webkit_network_proxy_settings_new("http://127.0.0.1:9", NULL);
        webkit_website_data_manager_set_network_proxy_settings(manager, WEBKIT_NETWORK_PROXY_MODE_CUSTOM, proxy);
        webkit_network_proxy_settings_free(proxy);
    }
#endif
    g_object_unref(manager);
    webkit_web_context_register_uri_scheme(context, "pokegio", request_page, NULL, NULL);
    WebKitSecurityManager *security = webkit_web_context_get_security_manager(context);
    webkit_security_manager_register_uri_scheme_as_secure(security, "pokegio");
    webkit_security_manager_register_uri_scheme_as_cors_enabled(security, "pokegio");
    WebKitWebView *web = WEBKIT_WEB_VIEW(webkit_web_view_new_with_context(context));
    g_object_unref(context);
    WebKitSettings *s = webkit_web_view_get_settings(web);
    g_object_set(s, "enable-html5-local-storage", TRUE,
                 "allow-file-access-from-file-urls", FALSE,
                 "allow-universal-access-from-file-urls", FALSE,
                 "javascript-can-open-windows-automatically", FALSE,
                 "enable-developer-extras", FALSE, NULL);
    GdkRGBA navy;
    gdk_rgba_parse(&navy, "#07111e");
    webkit_web_view_set_background_color(web, &navy);
    g_signal_connect(web, "decide-policy", G_CALLBACK(navigation), NULL);
    g_signal_connect(web, "permission-request", G_CALLBACK(deny_permission), NULL);
    g_signal_connect(web, "context-menu", G_CALLBACK(gtk_true), NULL);
    return web;
}

static void save_preferences(void) {
    if (!gtk_window_is_maximized(GTK_WINDOW(main_window))) {
        int w, h;
        gtk_window_get_size(GTK_WINDOW(main_window), &w, &h);
        g_key_file_set_integer(settings, "janela", "largura", w);
        g_key_file_set_integer(settings, "janela", "altura", h);
    }
    g_key_file_set_boolean(settings, "janela", "fixar", gtk_toggle_button_get_active(GTK_TOGGLE_BUTTON(pin)));
    g_key_file_save_to_file(settings, settings_path, NULL);
}

static gboolean quit_window(GtkWidget *widget, GdkEvent *event, gpointer data) {
    save_preferences();
    gtk_widget_hide(bubble);
    gtk_widget_hide(main_window);
    g_application_quit(G_APPLICATION(gtk_window_get_application(GTK_WINDOW(main_window))));
    return TRUE;
}

static void close_clicked(GtkWidget *widget, gpointer data) {
    quit_window(widget, NULL, NULL);
}

static void pin_changed(GtkToggleButton *button, gpointer data) {
    gboolean on = gtk_toggle_button_get_active(button);
    gtk_window_set_keep_above(GTK_WINDOW(main_window), on);
    gtk_widget_set_tooltip_text(pin, on ? "Desafixar janela" : "Manter acima das outras janelas");
}

static void restore(void) {
    gtk_widget_hide(bubble);
    gtk_widget_show_all(main_window);
    gtk_window_present(GTK_WINDOW(main_window));
    gtk_widget_grab_focus(GTK_WIDGET(view));
}

static void fold(GtkWidget *widget, gpointer data) {
    int x, y;
    gtk_window_get_position(GTK_WINDOW(main_window), &x, &y);
    if (g_key_file_has_key(settings, "icone", "x", NULL)) {
        int bx = g_key_file_get_integer(settings, "icone", "x", NULL);
        int by = g_key_file_get_integer(settings, "icone", "y", NULL);
        GdkMonitor *monitor = gdk_display_get_monitor_at_point(gdk_display_get_default(), bx+26, by+26);
        GdkRectangle work;
        gdk_monitor_get_workarea(monitor, &work);
        x = CLAMP(bx, work.x, work.x+work.width-56);
        y = CLAMP(by, work.y, work.y+work.height-56);
    }
    save_preferences();
    gtk_widget_hide(main_window);
    gtk_window_move(GTK_WINDOW(bubble), x, y);
    gtk_widget_show_all(bubble);
}

static gboolean icon_press(GtkWidget *widget, GdkEventButton *e, gpointer data) {
    if (e->button != GDK_BUTTON_PRIMARY) return FALSE;
    start_x = e->x_root;
    start_y = e->y_root;
    dragging = FALSE;
    return TRUE;
}

static gboolean icon_move(GtkWidget *widget, GdkEventMotion *e, gpointer data) {
    if ((e->state & GDK_BUTTON1_MASK) && !dragging &&
        gtk_drag_check_threshold(widget, start_x, start_y, e->x_root, e->y_root)) {
        dragging = TRUE;
        gtk_window_begin_move_drag(GTK_WINDOW(bubble), 1, e->x_root, e->y_root, e->time);
    }
    return TRUE;
}

static gboolean icon_release(GtkWidget *widget, GdkEventButton *e, gpointer data) {
    if (e->button == GDK_BUTTON_PRIMARY && !dragging) restore();
    return TRUE;
}

static gboolean remember_icon(GtkWidget *widget, GdkEventConfigure *e, gpointer data) {
    g_key_file_set_integer(settings, "icone", "x", e->x);
    g_key_file_set_integer(settings, "icone", "y", e->y);
    return FALSE;
}

// O mesmo recorte de 16/54 do Android. O Cairo usa a escala física da tela.
static void paint_icon(cairo_t *cr, double side, gboolean transparent) {
    const double radius = side * 16.0 / 54.0;
    cairo_save(cr);
    cairo_set_operator(cr, CAIRO_OPERATOR_SOURCE);
    if (transparent) cairo_set_source_rgba(cr, 0, 0, 0, 0);
    else cairo_set_source_rgb(cr, 7.0/255, 18.0/255, 32.0/255);
    cairo_paint(cr);
    cairo_new_path(cr);
    cairo_arc(cr, side-radius, radius, radius, -G_PI_2, 0);
    cairo_arc(cr, side-radius, side-radius, radius, 0, G_PI_2);
    cairo_arc(cr, radius, side-radius, radius, G_PI_2, G_PI);
    cairo_arc(cr, radius, radius, radius, G_PI, G_PI+G_PI_2);
    cairo_close_path(cr);
    cairo_scale(cr, side/gdk_pixbuf_get_width(logo), side/gdk_pixbuf_get_height(logo));
    gdk_cairo_set_source_pixbuf(cr, logo, 0, 0);
    cairo_pattern_set_extend(cairo_get_source(cr), CAIRO_EXTEND_PAD);
    cairo_pattern_set_filter(cairo_get_source(cr), CAIRO_FILTER_BEST);
    cairo_fill(cr);
    cairo_restore(cr);
}

static gboolean draw_icon(GtkWidget *area, cairo_t *cr, gpointer data) {
    GdkScreen *screen = gtk_widget_get_screen(area);
    gboolean alpha = gdk_screen_is_composited(screen) &&
                     gtk_widget_get_visual(bubble) == gdk_screen_get_rgba_visual(screen);
    paint_icon(cr, MIN(gtk_widget_get_allocated_width(area), gtk_widget_get_allocated_height(area)), alpha);
    return TRUE;
}

static GtkWidget *make_icon(GtkApplication *app) {
    GtkWidget *win = gtk_application_window_new(app);
    gtk_window_set_title(GTK_WINDOW(win), "POKEGIO Mini");
    gtk_window_set_decorated(GTK_WINDOW(win), FALSE);
    gtk_window_set_resizable(GTK_WINDOW(win), FALSE);
    gtk_window_set_keep_above(GTK_WINDOW(win), TRUE);
    gtk_window_set_default_size(GTK_WINDOW(win), 56, 56);
    gtk_widget_set_name(win, "mini");
    GdkVisual *rgba = gdk_screen_get_rgba_visual(gtk_widget_get_screen(win));
    if (rgba) gtk_widget_set_visual(win, rgba);
    gtk_widget_set_app_paintable(win, TRUE);
    gtk_widget_set_tooltip_text(win, "Restaurar POKEGIO");
    GtkWidget *area = gtk_event_box_new();
    gtk_event_box_set_visible_window(GTK_EVENT_BOX(area), FALSE);
    gtk_widget_add_events(area, GDK_BUTTON_PRESS_MASK | GDK_BUTTON_RELEASE_MASK | GDK_POINTER_MOTION_MASK);
    gtk_widget_set_size_request(area, 56, 56);
    g_signal_connect(area, "draw", G_CALLBACK(draw_icon), NULL);
    gtk_container_add(GTK_CONTAINER(win), area);
    g_signal_connect(area, "button-press-event", G_CALLBACK(icon_press), NULL);
    g_signal_connect(area, "motion-notify-event", G_CALLBACK(icon_move), NULL);
    g_signal_connect(area, "button-release-event", G_CALLBACK(icon_release), NULL);
    g_signal_connect(win, "configure-event", G_CALLBACK(remember_icon), NULL);
    g_signal_connect(win, "delete-event", G_CALLBACK(quit_window), NULL);
    return win;
}

static GtkWidget *opacity_scale;
static void opacity_changed(GtkRange *range, gpointer label) {
    gint value = CLAMP((gint)gtk_range_get_value(range), 30, 100);
    gchar caption[32];
    g_snprintf(caption, sizeof caption, "Opacidade  %d%%", value);
    gtk_label_set_text(GTK_LABEL(label), caption);
    gtk_widget_set_opacity(main_window, value / 100.0);
    g_key_file_set_integer(settings, "janela", "opacidade", value);
}
static void opacity_reset(GtkWidget *widget, gpointer data) {
    gtk_range_set_value(GTK_RANGE(opacity_scale), 100);
}
static GtkWidget *make_opacity(void) {
    GtkWidget *toggle = gtk_menu_button_new();
    gtk_button_set_label(GTK_BUTTON(toggle), "◐");
    gtk_widget_set_tooltip_text(toggle, "Ajustar opacidade");
    atk_object_set_name(gtk_widget_get_accessible(toggle), "Opacidade");
    gtk_widget_set_name(toggle, "opacity");
    GtkWidget *popup = gtk_popover_new(toggle);
    GtkWidget *box = gtk_box_new(GTK_ORIENTATION_VERTICAL, 6);
    gtk_container_set_border_width(GTK_CONTAINER(box), 10);
    GtkWidget *label = gtk_label_new(NULL);
    opacity_scale = gtk_scale_new_with_range(GTK_ORIENTATION_HORIZONTAL, 30, 100, 1);
    gtk_widget_set_size_request(opacity_scale, 160, -1);
    gtk_scale_set_draw_value(GTK_SCALE(opacity_scale), FALSE);
    gtk_range_set_round_digits(GTK_RANGE(opacity_scale), 0);
    atk_object_set_name(gtk_widget_get_accessible(opacity_scale), "Opacidade em porcentagem");
    gint n = g_key_file_get_integer(settings, "janela", "opacidade", NULL);
    gtk_range_set_value(GTK_RANGE(opacity_scale), n >= 30 && n <= 100 ? n : 100);
    g_signal_connect(opacity_scale, "value-changed", G_CALLBACK(opacity_changed), label);
    opacity_changed(GTK_RANGE(opacity_scale), label);
    GtkWidget *reset = gtk_button_new_with_label("Restaurar 100%");
    g_signal_connect(reset, "clicked", G_CALLBACK(opacity_reset), NULL);
    gtk_container_add(GTK_CONTAINER(box), label);
    gtk_container_add(GTK_CONTAINER(box), opacity_scale);
    gtk_container_add(GTK_CONTAINER(box), reset);
    gtk_container_add(GTK_CONTAINER(popup), box);
    gtk_widget_show_all(box);
    gtk_menu_button_set_popover(GTK_MENU_BUTTON(toggle), popup);
    return toggle;
}

static GtkWidget *make_bar(void) {
    GtkWidget *bar = gtk_header_bar_new();
    gtk_header_bar_set_show_close_button(GTK_HEADER_BAR(bar), FALSE);
    gtk_widget_set_name(bar, "topo");
    GdkPixbuf *small = gdk_pixbuf_scale_simple(logo, 24, 24, GDK_INTERP_BILINEAR);
    gtk_header_bar_pack_start(GTK_HEADER_BAR(bar), gtk_image_new_from_pixbuf(small));
    g_object_unref(small);
    GtkWidget *title = gtk_label_new("POKEGIO");
    gtk_header_bar_pack_start(GTK_HEADER_BAR(bar), title);
    gtk_header_bar_pack_start(GTK_HEADER_BAR(bar), make_opacity());
    gtk_header_bar_set_custom_title(GTK_HEADER_BAR(bar), gtk_label_new(""));
    GtkWidget *close = gtk_button_new_with_label("×");
    gtk_widget_set_name(close, "fechar");
    gtk_widget_set_tooltip_text(close, "Fechar");
    minimize_button = gtk_button_new_with_label("−");
    gtk_widget_set_tooltip_text(minimize_button, "Recolher para o ícone flutuante");
    pin = gtk_toggle_button_new_with_label("Fixar");
    gtk_header_bar_pack_end(GTK_HEADER_BAR(bar), close);
    gtk_header_bar_pack_end(GTK_HEADER_BAR(bar), minimize_button);
    gtk_header_bar_pack_end(GTK_HEADER_BAR(bar), pin);
    g_signal_connect(close, "clicked", G_CALLBACK(close_clicked), NULL);
    g_signal_connect(minimize_button, "clicked", G_CALLBACK(fold), NULL);
    g_signal_connect(pin, "toggled", G_CALLBACK(pin_changed), NULL);
    gboolean above = !g_key_file_has_key(settings, "janela", "fixar", NULL) ||
        g_key_file_get_boolean(settings, "janela", "fixar", NULL);
    gtk_toggle_button_set_active(GTK_TOGGLE_BUTTON(pin), above);
    pin_changed(GTK_TOGGLE_BUTTON(pin), NULL);
    return bar;
}

#ifdef TEST_GUI
#include "smoke.h"
#endif

static void activate(GtkApplication *app, gpointer data) {
    if (main_window) { restore(); return; }
    gchar *dir = g_build_filename(g_get_user_config_dir(), "pokegio", NULL);
    g_mkdir_with_parents(dir, 0700);
    settings_path = g_build_filename(dir, "janela.ini", NULL);
    g_free(dir);
    settings = g_key_file_new();
    g_key_file_load_from_file(settings, settings_path, G_KEY_FILE_NONE, NULL);
    logo = gdk_pixbuf_new_from_resource(RES "icon.png", NULL);
    gtk_window_set_default_icon(logo);
    GtkCssProvider *style = gtk_css_provider_new();
    gtk_css_provider_load_from_resource(style, RES "style.css");
    gtk_style_context_add_provider_for_screen(gdk_screen_get_default(),
        GTK_STYLE_PROVIDER(style), GTK_STYLE_PROVIDER_PRIORITY_APPLICATION);
    g_object_unref(style);
    main_window = gtk_application_window_new(app);
    GdkVisual *rgba = gdk_screen_get_rgba_visual(gtk_widget_get_screen(main_window));
    if (rgba) gtk_widget_set_visual(main_window, rgba);
    gtk_window_set_title(GTK_WINDOW(main_window), "POKEGIO");
    gtk_window_set_titlebar(GTK_WINDOW(main_window), make_bar());
    gtk_window_set_resizable(GTK_WINDOW(main_window), TRUE);
    gtk_widget_set_size_request(main_window, 270, 240);
    GdkDisplay *display = gdk_display_get_default();
    GdkMonitor *monitor = gdk_display_get_primary_monitor(display);
    if (!monitor) monitor = gdk_display_get_monitor(display, 0);
    GdkRectangle work;
    gdk_monitor_get_workarea(monitor, &work);
    int w = g_key_file_get_integer(settings, "janela", "largura", NULL);
    int h = g_key_file_get_integer(settings, "janela", "altura", NULL);
    gtk_window_set_default_size(GTK_WINDOW(main_window),
        CLAMP(w > 0 ? w : 478, 270, MAX(270,work.width-32)),
        CLAMP(h > 0 ? h : 921, 240, MAX(240,work.height-80)));
    gtk_window_set_position(GTK_WINDOW(main_window), GTK_WIN_POS_CENTER);
    bubble = make_icon(app);
    view = create_guide();
    gtk_container_add(GTK_CONTAINER(main_window), GTK_WIDGET(view));
    g_signal_connect(main_window, "delete-event", G_CALLBACK(quit_window), NULL);
    restore();
    webkit_web_view_load_uri(view, PAGE);
#ifdef TEST_GUI
    start_smoke_test();
#else
    start_update_check();
#endif
}

int main(int argc, char **argv) {
    g_set_application_name("POKEGIO");
    GtkApplication *app = gtk_application_new("br.com.pokegio.Linux", (GApplicationFlags)0);
    g_signal_connect(app, "activate", G_CALLBACK(activate), NULL);
    int status = g_application_run(G_APPLICATION(app), argc, argv);
    g_object_unref(app);
    if (logo) g_object_unref(logo);
    if (settings) g_key_file_unref(settings);
    g_free(settings_path);
    apply_update();
    return result ? result : status;
}
