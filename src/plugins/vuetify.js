import { createVuetify } from "vuetify";
import "vuetify/styles";
import "@mdi/font/css/materialdesignicons.css";

const vuetify = createVuetify({
  theme: {
    defaultTheme: "light",
    themes: {
      light: {
        colors: {
          primary: "#5b7fff",
          secondary: "#ff6b6b",
          surface: "#ffffff",
        },
      },
    },
  },
});

export default vuetify;
