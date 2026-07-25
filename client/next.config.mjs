/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  // Hosted at Catalyst web client under /app
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || "",
  images: { unoptimized: true },
};

export default nextConfig;
