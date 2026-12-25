// ترويسات الحماية – MR.MAS
export const SECURITY = {
  "Strict-Transport-Security": "max-age=31536000",            // المتصفح لا يفتح الموقع إلا مشفّرًا
  "X-Content-Type-Options": "nosniff",                        // لا يفسَّر ملف على أنه نوع آخر
  "X-Frame-Options": "SAMEORIGIN",                            // لا يُعرض الموقع داخل موقع آخر لخداع المستخدم
  "Content-Security-Policy": "frame-ancestors 'self'",
  "Referrer-Policy": "strict-origin-when-cross-origin",       // لا تُرسل روابط الصفحات الداخلية إلى مواقع أخرى
  "Permissions-Policy": "camera=(), geolocation=(), payment=(), usb=(), microphone=(self)"
};
