/**生成树 */
export function buildTreeRoutes(routes: any[] = []): any[] {
  const first_level_routes = [] as any[]
  const child_level_routes = [] as any[]
  routes.forEach((route) => {
    if (!route.parentId) {
      first_level_routes.push(route)
    } else {
      child_level_routes.push(route)
    }
  })
  function run(routes: any[]) {
    routes.forEach((firstLevel) => {
      const id = firstLevel.id
      const delIndexs: number[] = [] // 删除的下标
      const child_routes = child_level_routes.filter((item, index) => {
        if (item.parentId === id) {
          delIndexs.push(index)
          return true
        }
      })
      firstLevel.children = run(child_routes)
    })

    return routes
  }
  run(first_level_routes)
  console.log('生成动态路由树', first_level_routes)
  return first_level_routes
}
