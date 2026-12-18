type Feature = {
  number: string;
  icon: string;
  title: string;
  description: string;
  className: string;
};

export default function FeatureCard({ feature }: { feature: Feature }) {
  return (
    <article className={`feature-card ${feature.className}`}>
      <div className="feature-card-top">
        <span className="feature-icon" aria-hidden="true">{feature.icon}</span>
        <span className="feature-number">{feature.number}</span>
      </div>
      <h3>{feature.title}</h3>
      <p>{feature.description}</p>
      <span className="feature-decoration" aria-hidden="true" />
    </article>
  );
}
