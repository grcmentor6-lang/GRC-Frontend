import Link from "next/link";

export default function CheckoutCancelPage() {
  return (
    <div className="bg-white rounded-2xl ring-1 ring-slate-200/70 p-7">
      <h1 className="text-[20px] font-semibold tracking-tight text-slate-900">Payment cancelled</h1>
      <p className="text-[13px] text-slate-500 mt-1.5 leading-relaxed">Nothing was charged. Your account is safe, and you can pay whenever you are ready.</p>
      <Link href="/checkout" className="focus-ring mt-5 h-10 w-full rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[13px] font-medium flex items-center justify-center no-underline">Back to checkout</Link>
    </div>
  );
}
