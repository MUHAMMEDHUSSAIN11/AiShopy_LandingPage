'use client'

const MESSAGES = [
  { from: 'customer', text: 'Hi, is the check shirt still available?' },
  { from: 'shop', text: 'Yes! Check Shirt, ₹499. Which size?' },
  { from: 'customer', text: 'M, please' },
  { from: 'shop', text: 'Here is your order link. Thank you!' },
] as const

export default function InstagramChat({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex h-full flex-col bg-white text-[#16191e]" aria-label="Instagram chat where AiShopy answers a customer">
      <div className={`flex items-center gap-2.5 border-b border-[#efefef] ${compact ? 'px-3 py-2.5' : 'px-3.5 py-3'}`}>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[linear-gradient(135deg,#f58529,#dd2a7b_55%,#8134af)] text-[11px] font-semibold text-white">
          S
        </span>
        <div className="min-w-0">
          <p className="truncate text-[13px] font-semibold leading-tight">yourstore</p>
          <p className="text-[11px] text-[#8e8e8e]">Instagram</p>
        </div>
      </div>

      <div className={`flex flex-1 flex-col gap-2 ${compact ? 'px-2.5 py-3' : 'px-3 py-4'}`}>
        {MESSAGES.map((msg) => (
          <div key={msg.text} className={`flex ${msg.from === 'shop' ? 'justify-end' : 'justify-start'}`}>
            <p
              className={`max-w-[82%] rounded-[18px] px-3 py-2 text-[12px] leading-snug ${
                msg.from === 'shop'
                  ? 'rounded-br-md bg-[linear-gradient(135deg,#f58529,#dd2a7b_60%,#8134af)] text-white'
                  : 'rounded-bl-md bg-[#efefef] text-[#16191e]'
              }`}
            >
              {msg.text}
            </p>
          </div>
        ))}
      </div>

      <div className="border-t border-[#efefef] px-3 py-2.5">
        <div className="rounded-full bg-[#efefef] px-3 py-2 text-[12px] text-[#8e8e8e]">Message...</div>
      </div>
    </div>
  )
}
