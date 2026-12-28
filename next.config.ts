import type { NextConfig } from "next";

/** Every page is built ahead of time into out/, and served as plain files. */
const nextConfig: NextConfig = { output: "export", images: { unoptimized: true } };

export default nextConfig;
