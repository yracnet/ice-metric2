import { useRoutes } from "react-router";
import routes from "~react-pages";

export const Fallback = () => {
  return <div>Cargando</div>;
};

export const Main = () => {
  const r = useRoutes(routes);
  return <>{r}</>;
};
