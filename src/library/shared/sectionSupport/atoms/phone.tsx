import { FaPhone } from "react-icons/fa";
import { CTA } from "./cta.tsx";
import { Body } from "./body.tsx";
import { ThemeColor } from "@yext/visual-editor";
import {
  formatPhoneNumber,
  getBackgroundColorClasses,
  getBackgroundColorStyle,
  getTextColorClass,
  getTextColorStyle,
} from "@yext/visual-editor/section-library-support";

export { formatPhoneNumber };

export type PhoneAtomProps = {
  phoneNumber: string;
  label?: string;
  eventName?: string;
  backgroundColor?: ThemeColor;
  format: "domestic" | "international" | undefined;
  includeHyperlink: boolean;
  includeIcon: boolean;
  linkColor?: ThemeColor;
  labelColor?: ThemeColor;
  iconColor?: ThemeColor;
  onClick?: () => void;
};

export const PhoneAtom = (props: PhoneAtomProps) => {
  const formattedPhoneNumber = formatPhoneNumber(
    props.phoneNumber,
    props.format
  );

  // If a custom click handler is provided, the phone number doesn't get
  // link-ified in the pages-components Link component, so we have to
  // preemptively format it for tel: links here.
  const phoneNumberLink = props.onClick
    ? sanitizePhoneForTelHref(props.phoneNumber)
    : props.phoneNumber;

  return (
    <div className={"components flex gap-2 items-center"}>
      {props.includeIcon &&
        (props.backgroundColor ? (
          <div
            className={`h-10 w-10 flex justify-center rounded-full items-center ${getBackgroundColorClasses(
              props.backgroundColor
            )}`}
            style={getBackgroundColorStyle(props.backgroundColor)}
          >
            <FaPhone
              className={`w-4 h-4 ${getTextColorClass(props.iconColor) ?? ""}`}
              style={getTextColorStyle(props.iconColor)}
            />
          </div>
        ) : (
          <FaPhone
            className={`w-4 h-4 ${getTextColorClass(props.iconColor) ?? ""}`}
            style={getTextColorStyle(props.iconColor)}
          />
        ))}
      {props.label && (
        <Body className="font-bold" color={props.labelColor}>
          {props.label}
        </Body>
      )}
      {props.includeHyperlink ? (
        <CTA
          link={phoneNumberLink}
          label={formattedPhoneNumber}
          linkType="PHONE"
          normalizeLink={false}
          variant="link"
          eventName={props.eventName}
          color={props.linkColor}
          onClick={props.onClick}
          alwaysHideCaret={true}
        />
      ) : (
        <Body color={props.linkColor}>{formattedPhoneNumber}</Body>
      )}
    </div>
  );
};

/**
 * sanitizePhoneForTelHref formats a phone number string for use in a tel: link.
 * It keeps only digits and at most one leading plus. If the input already starts with "tel:", it returns it as-is.
 * @param rawPhone The raw phone number string.
 * @returns A sanitized tel: link string or undefined if input is invalid.
 */
function sanitizePhoneForTelHref(rawPhone?: string): string | undefined {
  if (!rawPhone) {
    return undefined;
  }
  if (rawPhone.startsWith("tel:")) {
    return rawPhone;
  }

  // Remove any '+' that is not the leading character and strip non-digits.
  const cleaned = rawPhone.replace(/(?!^\+)\+|[^\d+]/g, "");
  return `tel:${cleaned}`;
}
