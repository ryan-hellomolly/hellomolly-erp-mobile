module.exports = ({ config }) => {
  const url = process.env.EXPO_PUBLIC_ERP_URL;
  const bundleIdentifier = process.env.ERP_IOS_BUNDLE_ID;
  const androidPackage = process.env.ERP_ANDROID_PACKAGE;
  const host = url?.startsWith("https://") ? new URL(url).host : undefined;
  return {
    ...config,
    ios: {
      ...config.ios,
      ...(bundleIdentifier ? { bundleIdentifier } : {}),
      ...(host && bundleIdentifier
        ? { associatedDomains: [`applinks:${host}`] }
        : {}),
    },
    android: {
      ...config.android,
      ...(androidPackage ? { package: androidPackage } : {}),
      ...(host && androidPackage
        ? {
            intentFilters: [
              {
                action: "VIEW",
                autoVerify: true,
                data: [{ scheme: "https", host, path: "/mobile/auth/return" }],
                category: ["BROWSABLE", "DEFAULT"],
              },
            ],
          }
        : {}),
    },
  };
};
