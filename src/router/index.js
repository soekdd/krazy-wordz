import { createRouter, createWebHistory } from "vue-router";

import Home from "@/pages/Home.vue";
import NewGame from "@/pages/NewGame.vue";
import Game from "@/pages/Game.vue";
import Wait from "@/pages/Wait.vue";
import Compare from "@/pages/Compare.vue";
import Show from "@/pages/Show.vue";
import Next from "@/pages/Next.vue";

const routes = [
  { path: "/", name: "home", component: Home },
  { path: "/new", name: "new", component: NewGame },
  { path: "/game", name: "game", component: Game },
  { path: "/wait", name: "wait", component: Wait },
  { path: "/compare", name: "compare", component: Compare },
  { path: "/show", name: "show", component: Show },
  { path: "/next", name: "next", component: Next },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

export default router;
