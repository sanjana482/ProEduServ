/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      { protocol: "https", hostname: "d3bat55ebwjhsf.cloudfront.net" },
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
  staticPageGenerationTimeout: 180, // seconds (default 60)
  async rewrites() {
    return [
      {
        source: "/top-10-boarding-schools-in-india",
        destination: "/schools?type=Boarding+School",
      },
    ];
  },
};

export default nextConfig;
