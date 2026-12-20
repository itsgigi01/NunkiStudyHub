import "./Avatar.scss";
import { initials, shortName } from "../../../utils/formatters.js";

export default function Avatar({ user, size = 32 }) {
  return (
    <div className="avatar" style={{ width: size, height: size }} title={shortName(user)}>
      {initials(user)}
    </div>
  );
}
