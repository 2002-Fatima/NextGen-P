import { FiAlertCircle, FiCheckCircle, FiInfo } from "react-icons/fi";

const Message = ({ variant = "info", children }) => {
  const getVariantStyles = () => {
    switch (variant) {
      case "success":
        return {
          wrapper: "bg-green-50 border-green-200",
          icon: <FiCheckCircle className="w-5 h-5 text-green-600" />,
          text: "text-green-800",
        };
      case "error":
      case "danger":
        return {
          wrapper: "bg-red-50 border-red-200",
          icon: <FiAlertCircle className="w-5 h-5 text-red-600" />,
          text: "text-red-800",
        };
      default:
        return {
          wrapper: "bg-primary-50 border-primary-200",
          icon: <FiInfo className="w-5 h-5 text-primary-600" />,
          text: "text-primary-800",
        };
    }
  };

  const styles = getVariantStyles();

  return (
    <div className={`p-4 rounded-lg border ${styles.wrapper} shadow-soft`}>
      <div className="flex items-start">
        <div className="flex-shrink-0">{styles.icon}</div>
        <div className={`ml-3 ${styles.text}`}>
          <div className="text-sm font-medium">{children}</div>
        </div>
      </div>
    </div>
  );
};

export default Message;
