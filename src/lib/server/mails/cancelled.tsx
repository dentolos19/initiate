import { BaseMail, MailDetails, MailText } from "./base";

export default function ServiceCancelledMail(props: { userName: string; serviceName: string; orderNumber: string }) {
  return (
    <BaseMail title={"Service Order Cancelled"} titleColor={"#e74c3c"} greeting={`Hello ${props.userName},`}>
      <MailText>Your service order was cancelled.</MailText>
      <MailDetails
        title={"Order Details"}
        backgroundColor={"#ffeaa7"}
        borderColor={"#fdcb6e"}
        details={{ Service: props.serviceName, "Order Number": props.orderNumber }}
      />
      <MailText>If you have questions about this, message the provider.</MailText>
    </BaseMail>
  );
}
