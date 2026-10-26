
function Hero() {
  return (
    <section className="relative isolate flex min-h-[340px] w-full items-center overflow-hidden rounded-[15px] bg-gradient-to-br from-[#FFF8F0] via-[#F5F5EB] to-[#E5F3E9] px-6 py-8 sm:min-h-[380px] sm:px-10 lg:min-h-[420px] lg:px-14">

      {/* Baby Video */}
      <video
        className="pointer-events-none absolute right-0 top-0 -z-20 h-full w-full object-cover object-center sm:w-[78%] lg:w-[70%]"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
      >
        <source
          src="/Videos/baby%20store.mp4"
          type="video/mp4"
        />
      </video>

      {/* Smooth Background Blend */}
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background: `
            linear-gradient(
              90deg,
              rgba(255,248,240,1) 0%,
              rgba(255,248,240,1) 25%,
              rgba(255,248,240,0.99) 38%,
              rgba(255,248,240,0.95) 48%,
              rgba(245,245,235,0.82) 58%,
              rgba(229,243,233,0.50) 70%,
              rgba(229,243,233,0.18) 82%,
              transparent 96%
            )
          `,
        }}
      />

      {/* Hero Text */}
      <div className="relative z-10 mx-auto w-full max-w-7xl py-4 sm:py-6 lg:py-10">
        <div className="max-w-xl lg:w-[52%]">

          <p className="mb-4 inline-block rounded-full border border-white/70 bg-white/70 px-4 py-2 text-sm font-medium text-[#C66F89] backdrop-blur-sm">
            Little things, lots of love
          </p>

          <h1 className="text-3xl font-bold leading-tight tracking-tight text-[#604653] sm:text-4xl lg:text-5xl">
            Everything your little one needs
          </h1>

          <p className="mt-4 max-w-lg text-sm leading-6 text-[#725D66] sm:text-base sm:leading-7">
            Discover adorable outfits, gentle skincare, playful toys, and
            everyday essentials made with love for your little ones.
          </p>

          <div className='mt-5 inline-flex items-center rounded-full bg-[#D97991] px-6 py-3 text-sm font-semibold text-white shadow-md transition duration-300 hover:bg-[#C76580] hover:shadow-lg'>
                Shop Collection
            <span className="ml-2">→</span>
          </div>


        </div>
      </div>
    </section>
  );
}

export default Hero;