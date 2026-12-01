/** @type {import('next').NextConfig} */
const nextConfig = {
  // Data is read from /data at build time, so every page is static.
  images: { unoptimized: true },
};
export default nextConfig;
