import { withPayload } from '@payloadcms/next/withPayload'

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  serverExternalPackages: [
    'pino',
    'pino-pretty',
    'thread-stream',
    'nodemailer',
    '@react-email/render',
    '@react-email/components',
  ],
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
