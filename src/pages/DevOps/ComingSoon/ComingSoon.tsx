import { Cable } from "lucide-react";
import { useNavigate } from "react-router-dom";
import "./ComingSoon.css";

interface Props { title: string; description?: string }
const ComingSoon = ({ title, description }: Props) => {
  const navigate = useNavigate();
  return <div className="module-unavailable"><section><span><Cable size={22} /></span><small>INTEGRATION PENDING</small><h1>{title}</h1><p>{description ?? "This capability does not have a connected backend contract yet. No operational data is being simulated."}</p><button type="button" onClick={() => navigate("/devops/dashboard")}>Back to Command Center</button></section></div>;
};
export default ComingSoon;
