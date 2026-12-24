import { BaseMail } from "./base";

export default function ServiceCompletedMail(props: {
  userName: string;
  serviceName: string;
  serviceProvider: string;
  orderNumber: string;
  completionDate: string;
}) {
  return (
    <BaseMail title={"Service Completed Successfully! 🎉"} titleColor={"#27ae60"} greeting={`Hello ${props.userName},`}>
      <p style={{ color: "#34495e", fontSize: "16px", lineHeight: "1.6" }}>
        Congratulations! Your service has been completed successfully.
      </p>

      <div
        style={{
          backgroundColor: "#d5f4e6",
          padding: "20px",
          borderRadius: "6px",
          margin: "20px 0",
          border: "2px solid #00b894",
        }}
      >
        <h2 style={{ color: "#2c3e50", fontSize: "18px", marginBottom: "15px" }}>Completion Summary</h2>
        <p style={{ margin: "8px 0", color: "#34495e" }}>
          <strong>Service:</strong> {props.serviceName}
        </p>
        <p style={{ margin: "8px 0", color: "#34495e" }}>
          <strong>Provider:</strong> {props.serviceProvider}
        </p>
        <p style={{ margin: "8px 0", color: "#34495e" }}>
          <strong>Order Number:</strong> {props.orderNumber}
        </p>
        <p style={{ margin: "8px 0", color: "#34495e" }}>
          <strong>Completion Date:</strong> {props.completionDate}
        </p>
      </div>

      <p style={{ color: "#34495e", fontSize: "16px", lineHeight: "1.6" }}>
        All deliverables are now available in your dashboard. Thank you for choosing our platform!
      </p>
    </BaseMail>
  );
}
