export function BaseMail(props: { title: string; titleColor?: string; greeting: string; children: React.ReactNode }) {
  return (
    <div
      style={{
        fontFamily: "Arial, sans-serif",
        maxWidth: "600px",
        margin: "0 auto",
        padding: "20px",
        backgroundColor: "#f9f9f9",
      }}
    >
      <div
        style={{
          backgroundColor: "#ffffff",
          padding: "30px",
          borderRadius: "8px",
          boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
        }}
      >
        <h1 style={{ color: props.titleColor || "#2c3e50", fontSize: "24px", marginBottom: "20px" }}>{props.title}</h1>

        <p style={{ color: "#34495e", fontSize: "16px", lineHeight: "1.6" }}>{props.greeting}</p>

        {props.children}

        <p style={{ color: "#7f8c8d", fontSize: "14px", marginTop: "30px" }}>
          Best regards,
          <br />
          The Initiate Platform Team
        </p>
      </div>
    </div>
  );
}

/** A line of body text. */
export function MailText(props: { children: React.ReactNode }) {
  return <p style={{ color: "#34495e", fontSize: "16px", lineHeight: "1.6" }}>{props.children}</p>;
}

/** The facts of an order, one labelled line each. */
export function MailDetails(props: {
  title: string;
  backgroundColor: string;
  borderColor?: string;
  details: Record<string, string>;
}) {
  return (
    <div
      style={{
        backgroundColor: props.backgroundColor,
        padding: "20px",
        borderRadius: "6px",
        margin: "20px 0",
        border: props.borderColor && `2px solid ${props.borderColor}`,
      }}
    >
      <h2 style={{ color: "#2c3e50", fontSize: "18px", marginBottom: "15px" }}>{props.title}</h2>
      {Object.entries(props.details).map(([label, value]) => (
        <p key={label} style={{ margin: "8px 0", color: "#34495e" }}>
          <strong>{label}:</strong> {value}
        </p>
      ))}
    </div>
  );
}
