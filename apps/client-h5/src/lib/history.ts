import { useNavigate, type NavigateFunction } from "react-router-dom";

/**路由返回逻辑，如果有历史记录则 back，否则返回兜底路径 */
export const routerBack = (
  navigate?: NavigateFunction,
  path = "/app/home",
) => {
  const nav = navigate || useNavigate();
  if (window.history.state && window.history.state.idx > 0) {
    nav(-1);
  } else {
    nav(path);
  }
}
