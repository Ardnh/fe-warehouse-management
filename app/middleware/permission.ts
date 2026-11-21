export default defineNuxtRouteMiddleware((to) => {
   const { hasAccess } = useAccess()

   const requiredPermission = to.meta.permission as string | undefined

   // Deny by default
   if (!requiredPermission) {
      return navigateTo('/403')
   }

   // Check permission
   if (!hasAccess(requiredPermission)) {
      return navigateTo('/403')
   }
})
