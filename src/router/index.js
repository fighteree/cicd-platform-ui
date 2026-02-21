import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'

import LoginPage from '../views/LoginPage.vue'
import HomeLayout from '../views/HomeLayout.vue'
import ReposPage from '../views/ReposPage.vue'
import ServersPage from '../views/ServersPage.vue'
import TasksPage from '../views/TasksPage.vue'
import BuildsPage from '../views/BuildsPage.vue'

const routes = [
  { path: '/login', component: LoginPage },
  {
    path: '/',
    component: HomeLayout,
    children: [
      { path: '', redirect: '/repos' },
      { path: 'repos', component: ReposPage },
      { path: 'servers', component: ServersPage },
      { path: 'tasks', component: TasksPage },
      { path: 'tasks/:taskId/builds', component: BuildsPage, props: true }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to) => {
  const auth = useAuthStore()
  if (to.path !== '/login' && !auth.token) return '/login'
  if (to.path === '/login' && auth.token) return '/'
})

export default router

