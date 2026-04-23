type FilterableItem = {
  title: string
  description: string
}

export const filterSubscribeList = <T extends FilterableItem>(
  list: T[],
  keyword: string
) => {
  const normalizedKeyword = keyword.trim().toLowerCase()
  if (!normalizedKeyword) {
    return list
  }

  return list.filter((item) => {
    const haystack = `${item.title} ${item.description}`.toLowerCase()
    return haystack.includes(normalizedKeyword)
  })
}
