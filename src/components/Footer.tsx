export default function Footer() {
  return (
    <footer className="border-t hairline mt-24">
      <div className="mx-auto max-w-wrap px-6 py-10 label-caps flex flex-col gap-2 md:flex-row md:justify-between">
        <span>© {new Date().getFullYear()} Storefront — considered goods, made to last.</span>
        <span>Payments secured by Razorpay</span>
      </div>
    </footer>
  );
}
