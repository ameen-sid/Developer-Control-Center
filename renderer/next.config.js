/** @type {import('next').NextConfig} */
module.exports = {
  output: 'export',
  distDir: process.env.NODE_ENV === 'production' ? '../app' : '.next',
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  transpilePackages: ['@imgly/background-removal', 'onnxruntime-web', '@google/model-viewer', 'upscaler'],
  experimental: {
    esmExternals: true,
  },
  webpack: (config) => {
    config.module.rules.push({
      test: /\.svg$/i,
      issuer: /\.[jt]sx?$/,
      use: [
        {
          loader: '@svgr/webpack',
          options: {
            svgoConfig: {
              plugins: [{ name: 'removeViewBox', active: false }],
            },
          },
        },
      ],
    })

    // Fix for 'import.meta' and Node.js modules in browser bundle
    config.module.rules.push({
      test: /\.m?js$/,
      include: /node_modules/,
      type: 'javascript/auto',
      resolve: {
        fullySpecified: false,
      },
    })

    // Specifically for onnxruntime-web ESM files
    config.module.rules.push({
      test: /\.mjs$/,
      include: /node_modules\/onnxruntime-web/,
      type: 'javascript/esm',
    })

    config.experiments = {
      ...config.experiments,
      topLevelAwait: true,
    }

    // Prevent bundling of Node.js specific modules in the renderer
    config.resolve.alias = {
      ...config.resolve.alias,
      'onnxruntime-node': false,
    }

    return config
  },
}

