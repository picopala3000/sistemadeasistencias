// webpack.config.js (si usas Create React App, puedes crear este archivo)
module.exports = {
  // ... otras configuraciones
  module: {
    rules: [
      {
        test: /\.(js|jsx|ts|tsx)$/,
        exclude: /node_modules/,
        use: {
          loader: 'babel-loader',
        },
      },
      {
        test: /\.css$/,
        use: ['style-loader', 'css-loader'],
      },
    ],
  },
  // Ignorar source maps problemáticos
  ignoreWarnings: [
    /Failed to parse source map/,
  ],
};