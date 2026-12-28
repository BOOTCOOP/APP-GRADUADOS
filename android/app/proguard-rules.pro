# Excepciones de R8 (minifyEnabled en build.gradle).
#
# Capacitor ya protege las clases de los plugins (extends Plugin) y Firebase trae
# sus propias reglas. Acá va lo que usa reflexión y ninguna librería declara: si
# falta una regla el build sale bien igual y la función falla recién en el teléfono,
# y solo en release. Al sumar o actualizar un plugin nativo, revisar si necesita.

# Los errores nativos en Play Console conservan archivo y línea.
-keepattributes SourceFile,LineNumberTable

# Anotaciones y genéricos que Capacitor, Capgo y Gson leen en ejecución.
-keepattributes *Annotation*,Signature

# Anotaciones de Capacitor. R8 no ve que alguien las instancie, deduce que
# `getAnnotation()` da siempre null y reemplaza por `throw null` el código que lee los
# permisos de los plugins: la app se cerraba al consultar el de notificaciones, o sea
# al abrir con sesión en Android 13+ (versionCode 28).
-keep @interface com.getcapacitor.annotation.** { *; }
-keep @interface com.getcapacitor.PluginMethod { *; }
-keep @interface com.getcapacitor.NativePlugin { *; }

# OTA (@capgo/capacitor-updater). Son las reglas del proguard-rules.pro del plugin,
# que no las exporta a la app (le falta consumerProguardFiles).
-keep class ee.forgr.capacitor_updater.** { *; }
-keep class com.getcapacitor.Bridge {
    com.getcapacitor.MessageHandler msgHandler;
}
-keep class com.getcapacitor.MessageHandler { *; }
-keep class com.getcapacitor.PluginCall {
    <init>(com.getcapacitor.MessageHandler, java.lang.String, java.lang.String, java.lang.String, com.getcapacitor.JSObject);
}
-keep class com.getcapacitor.PluginHandle {
    public void invoke(java.lang.String, com.getcapacitor.PluginCall);
}
# El mismo plugin busca estos dos por nombre.
-keep class androidx.webkit.WebViewFeature {
    public static final java.lang.String DOCUMENT_START_SCRIPT;
    public static boolean isFeatureSupported(java.lang.String);
}
-keep class androidx.webkit.WebViewCompat {
    public static *** addDocumentStartJavaScript(...);
}

# Cámara (@capacitor/camera): la librería de Ionic convierte sus modelos con Gson y
# no trae reglas.
-keep class io.ionic.libs.ioncameralib.model.** { *; }
