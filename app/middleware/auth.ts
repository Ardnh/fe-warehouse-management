export default defineNuxtRouteMiddleware(async (to) => {
   const userStore = useUserStore()

   // Load profile if not available
   if (userStore.userProfile === null) {
      try {
         await userStore.findProfile()
      } catch {
         return navigateTo('/')
      }
   }
})
