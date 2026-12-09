import LandingShowcase from '../../components/LandingShowcase.jsx'

function LandingPage() {
  return (
    <div className="flex flex-col overflow-y-auto overflow-x-hidden">
      <section>
        <div className="relative h-[92vh] w-full -scale-x-100 bg-[url('https://w.wallhaven.cc/full/2k/wallhaven-2kzymx.jpg')] bg-cover">
          <div className="relative z-10 ml-[-5rem] flex w-full -scale-x-100 flex-col items-start gap-5 font-semibold text-orange-950">
            <p className="mt-20 text-2xl">Good Coffee, Good Day</p>
            <p className="w-[45vw] text-start text-8xl font-bold">Elevate <br /> your Coffee Experience</p>
            <p className="w-[35vw] text-start text-2xl font-normal">Warm wood tables, the hum of the espresso machine, and freshly baked pastries every morning. Stop in for a velvety flat white, settle in with a book, or catch up with friends over afternoon cold brew.</p>
            <a href="/shop" className="z-20 cursor-pointer rounded-xl bg-orange-950 p-4 text-orange-100">Shop Now</a>
          </div>
          <div className="absolute inset-0 bg-linear-240 from-35% from-orange-100/90 via-black/30 to-transparent" />
        </div>
      </section>
      <LandingShowcase />
    </div>
  )
}

export default LandingPage