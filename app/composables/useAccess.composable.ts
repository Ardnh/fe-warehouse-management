export const useAccess = () => {
   const userStore = useUserStore()
   const { getPermissions } = storeToRefs(userStore)

   const permissionSet = computed(
      () =>
         new Set(
            getPermissions.value.map((permission: string) => {
               const [module, actions, desc] = permission.split(':')
               return `${module}:${actions}`
            })
         )
   )
   const permissionModuleSet = computed(
      () =>
         new Set(
            getPermissions.value.map((permission: string) => {
               const [module, actions, desc] = permission.split(':')
               return module
            })
         )
   )

   // reqAccess => warehouse:create
   const hasAccess = (reqAccess: string): boolean => permissionSet.value.has(reqAccess)

   // reqAccessModule => warehouse
   const hasAccessModule = (reqAccessModule: string): boolean => permissionModuleSet.value.has(reqAccessModule)

   return {
      hasAccess,
      hasAccessModule,
   }
}
