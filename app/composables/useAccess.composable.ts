export const useAccess = () => {
   const userStore = useUserStore()
   const { getPermissions } = storeToRefs(userStore)

   const permissionSet = computed(() => new Set(getPermissions.value))
   const hasAccess = (reqAccess: string): boolean => permissionSet.value.has(reqAccess)

   const hasAccessModule = (moduleName: string): boolean => {
      console.log(getPermissions.value)

      return getPermissions.value.some((permission) => {
         const [module] = permission.split(':')
         return `${module}:` === moduleName
      })
   }

   return {
      hasAccess,
      hasAccessModule,
   }
}
