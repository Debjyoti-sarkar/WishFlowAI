// Config plugin: release signing for local Gradle builds, from environment variables (never committed).
//   WISHFLOW_UPLOAD_STORE_FILE  absolute path to the upload keystore (.jks)
//   WISHFLOW_UPLOAD_STORE_PASSWORD / WISHFLOW_UPLOAD_KEY_ALIAS / WISHFLOW_UPLOAD_KEY_PASSWORD
// EAS Build ignores this and uses EAS-managed credentials. Without the variables, local release builds
// fall back to the debug key (fine for testing, NOT for Play Store upload).
const { withAppBuildGradle } = require("expo/config-plugins");

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    let gradle = cfg.modResults.contents;
    if (gradle.includes("WISHFLOW_UPLOAD_STORE_FILE")) return cfg;
    gradle = gradle.replace(
      /signingConfigs\s*\{/,
      `signingConfigs {
        release {
            if (System.getenv("WISHFLOW_UPLOAD_STORE_FILE")) {
                storeFile file(System.getenv("WISHFLOW_UPLOAD_STORE_FILE"))
                storePassword System.getenv("WISHFLOW_UPLOAD_STORE_PASSWORD")
                keyAlias System.getenv("WISHFLOW_UPLOAD_KEY_ALIAS")
                keyPassword System.getenv("WISHFLOW_UPLOAD_KEY_PASSWORD")
            }
        }`,
    );
    gradle = gradle.replace(
      /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig signingConfigs\.debug/,
      `$1signingConfig System.getenv("WISHFLOW_UPLOAD_STORE_FILE") ? signingConfigs.release : signingConfigs.debug`,
    );
    cfg.modResults.contents = gradle;
    return cfg;
  });
};
