/** Each route fades in briefly. Templates remount on navigation, layouts don't. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
