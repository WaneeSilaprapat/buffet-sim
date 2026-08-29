/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        buffet: {
          gold: "#FFD700",
          amber: "#FFC107",
          green: "#4CAF50",
          red: "#F44336",
        },
      },
    },
  },
  plugins: [],
};
