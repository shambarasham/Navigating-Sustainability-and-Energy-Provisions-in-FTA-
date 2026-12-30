import type { NextConfig } from "next";

const config: NextConfig = { output: "export", trailingSlash: process.env.FTA_TRACKER_DEMO === "1" };

export default config;
