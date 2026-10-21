import { ArrowRight, CheckCircle2, Cloud, LockKeyhole, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

import alibabaLogo from "../../../assets/cloud/alibaba.svg";
import awsLogo from "../../../assets/cloud/aws.svg";
import azureLogo from "../../../assets/cloud/azure.svg";
import gcpLogo from "../../../assets/cloud/gcp.svg";

import "./CloudProviders.css";

const providers = [
  {
    id: "azure",
    name: "Microsoft Azure",
    description: "Organization-scoped Azure connections for infrastructure discovery and future CI/CD delivery.",
    availability: "Available",
    detail: "Subscriptions, resource groups, ACR and Container Apps",
    logo: azureLogo,
    available: true,
  },
  {
    id: "aws",
    name: "Amazon Web Services",
    description: "Planned reusable AWS integrations for future infrastructure discovery and deployment workflows.",
    availability: "Coming soon",
    detail: "No AWS account connection is active",
    logo: awsLogo,
    available: false,
  },
  {
    id: "gcp",
    name: "Google Cloud",
    description: "Planned reusable GCP integrations for infrastructure discovery and future delivery workflows.",
    availability: "Coming soon",
    detail: "No Google Cloud integration is active",
    logo: gcpLogo,
    available: false,
  },
  {
    id: "alibaba",
    name: "Alibaba Cloud",
    description: "Planned reusable Alibaba Cloud integrations for future enterprise deployment scenarios.",
    availability: "Coming soon",
    detail: "No Alibaba Cloud integration is active",
    logo: alibabaLogo,
    available: false,
  },
] as const;

const CloudProviders = () => (
  <div className="cloud-provider-page">
    <header className="cloud-provider-hero">
      <div>
        <span className="cloud-provider-eyebrow"><Cloud size={15} /> Integrations / Cloud Providers</span>
        <h1>Cloud Providers</h1>
        <p>Manage reusable organization-scoped cloud integrations for infrastructure discovery and future CI/CD delivery.</p>
      </div>
      <div className="cloud-provider-trust"><LockKeyhole size={17} /><span><strong>Tenant isolated</strong>Credentials never return to the browser</span></div>
    </header>

    <section className="cloud-provider-intro" aria-label="Cloud integration model">
      <span><Sparkles size={17} /></span>
      <div><strong>Connect once. Reuse safely.</strong><p>Provider connections are designed for Infrastructure, CI pipelines, CD pipelines and deployment workflows without duplicating credentials.</p></div>
    </section>

    <section className="cloud-provider-grid" aria-label="Available cloud providers">
      {providers.map((provider) => (
        <article className={`cloud-provider-card ${provider.available ? "available" : "unavailable"}`} key={provider.id}>
          <header>
            <span className={`cloud-provider-logo ${provider.id}`}>
              <img src={provider.logo} alt={`${provider.name} logo`} />
            </span>
            <span className={`cloud-provider-status ${provider.available ? "available" : "planned"}`}>
              {provider.available ? <CheckCircle2 size={13} /> : <span aria-hidden="true" />}{provider.availability}
            </span>
          </header>
          <div className="cloud-provider-copy">
            <h2>{provider.name}</h2>
            <p>{provider.description}</p>
          </div>
          <footer>
            <small>{provider.detail}</small>
            {provider.available ? (
              <Link to="/devops/integrations/cloud-providers/azure">Open Azure <ArrowRight size={16} /></Link>
            ) : (
              <button type="button" disabled aria-disabled="true">Unavailable</button>
            )}
          </footer>
        </article>
      ))}
    </section>

    <footer className="cloud-provider-footnote"><LockKeyhole size={16} /><span>Cloud connections require verified organization access and explicit provider permissions. No provider is marked connected until validation succeeds.</span></footer>
  </div>
);

export default CloudProviders;
