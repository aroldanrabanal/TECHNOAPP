import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.technoapp.prague",
  appName: "TechnoApp",
  webDir: "out",
  android: {
    allowMixedContent: true,
  },
};

export default config;
