// Account pages read the customer's session on every request.
export const instant = false;

export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return children;
}
