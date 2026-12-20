import StateBlock from "../../components/molecules/StateBlock/StateBlock.jsx";

export default function NotFound() {
  return (
    <StateBlock
      kind="notfound"
      title="Página no encontrada"
      message="La dirección que abriste no existe. Volvé al inicio para seguir."
      backTo="/home"
      backLabel="Ir al inicio"
    />
  );
}
