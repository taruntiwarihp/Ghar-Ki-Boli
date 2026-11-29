/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // lets a phone open the dev server through an ngrok HTTPS tunnel (mic needs HTTPS)
  allowedDevOrigins: ['*.ngrok-free.app', '*.ngrok-free.dev', '*.ngrok.app', '*.trycloudflare.com'],
};

export default nextConfig;
