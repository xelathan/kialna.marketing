/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  async rewrites() {
    return {
      afterFiles: [
        {
          source: "/uploads/:filename",
          destination: "/api/uploads/:filename",
        },
      ],
    };
  },
};

export default nextConfig;
