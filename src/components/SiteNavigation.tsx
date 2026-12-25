const links = [
  ['Proyek', 'features'],
  ['Sertifikasi', 'pricing'],
  ['FAQ', 'faqs'],
];

export default function SiteNavigation() {
  return (
    <>
      <div
        data-navigation="mobile"
        className="container fixed top-0 left-0 pt-16 w-full px-16 z-10 lg:hidden sm:px-48"
        data-scope-navigation=""
      >
        <div
          className="opacity-0 js-fade-mob | shadow | bg-nav border border-[#9C9C9C] rounded-2 p-6 pl-8"
          data-scope-navigation=""
        >
          <div
            className="flex justify-between items-center"
            data-scope-navigation=""
          >
            <a
              href="/"
              className="js-fade-mob | pf-nav-name font-graphik font-500 opacity-0"
            >
              Sayyid F. Ihsan
            </a>
            <button
              className="opacity-0 js-fade-mob | inline-flex items-center gap-12 relative h-20"
              data-scope-navigation=""
            >
              <div
                className="overflow-hidden pr-8 -mr-8"
                data-scope-navigation=""
              >
                <div className="relative" data-scope-navigation="">
                  <div
                    className="font-geist text-12 font-500 leading-1 -tracking-2 text-[#212121]"
                    data-scope-navigation=""
                  >
                    {' Menu '}
                  </div>
                  <div
                    className="font-geist text-12 font-500 leading-1 -tracking-2 text-[#212121] absolute top-full h-full"
                    data-scope-navigation=""
                  >
                    {' Tutup '}
                  </div>
                </div>
              </div>
              <div
                className="bg-[#3B60C5] absolute w-19 h-6 top-1 right-1 scale-x-0 origin-left"
                data-scope-navigation=""
              />
              <div
                className="bg-[#3B60C5] absolute w-19 h-6 top-13 right-1 scale-x-0 origin-right"
                data-scope-navigation=""
              />
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="size-20 relative z-2"
                viewBox="0 0 20 20"
                fill="none"
                data-scope-navigation=""
              >
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M19.375 0C19.7202 0 20 0.279822 20 0.625V19.375C20 19.7202 19.7202 20 19.375 20H0.625C0.279822 20 0 19.7202 0 19.375V0.625C0 0.279822 0.279822 0 0.625 0H19.375ZM1.875 13.75C1.52982 13.75 1.25 14.0298 1.25 14.375V18.125C1.25 18.4702 1.52982 18.75 1.875 18.75H18.125C18.4702 18.75 18.75 18.4702 18.75 18.125V14.375C18.75 14.0298 18.4702 13.75 18.125 13.75H1.875ZM1.875 7.5C1.52982 7.5 1.25 7.77982 1.25 8.125V11.875C1.25 12.2202 1.52982 12.5 1.875 12.5H18.125C18.4702 12.5 18.75 12.2202 18.75 11.875V8.125C18.75 7.77982 18.4702 7.5 18.125 7.5H1.875ZM1.875 1.25C1.52982 1.25 1.25 1.52982 1.25 1.875V5.625C1.25 5.97018 1.52982 6.25 1.875 6.25H18.125C18.4702 6.25 18.75 5.97018 18.75 5.625V1.875C18.75 1.52982 18.4702 1.25 18.125 1.25H1.875Z"
                  fill="#3B60C5"
                  data-scope-navigation=""
                />
              </svg>
            </button>
          </div>
          <div
            className="pointer-events-none h-0 overflow-hidden"
            data-scope-navigation=""
          >
            <div
              className="flex flex-col items-center justify-center pt-90 pb-32"
              data-scope-navigation=""
            >
              <ul
                className="mb-32 font-graphik text-[#373737] text-36 font-500 leading-1.3 -tracking-2 text-center"
                data-scope-navigation=""
              >
                <li data-scope-navigation="">
                  <a
                    className="pointer-events-auto"
                    href="/?section=features"
                    data-scope-navigation=""
                  >
                    {'Proyek'}
                  </a>
                </li>
                <li data-scope-navigation="">
                  <a
                    className="pointer-events-auto"
                    href="/?section=pricing"
                    data-scope-navigation=""
                  >
                    {'Sertifikasi'}
                  </a>
                </li>
                <li data-scope-navigation="">
                  <a
                    className="pointer-events-auto"
                    href="/?section=faqs"
                    data-scope-navigation=""
                  >
                    {'Tanya Jawab'}
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
      <nav
        data-navigation="desktop"
        className="pf-nav | hidden lg:block z-3 top-16 left-1/2 -translate-x-1/2 absolute"
        data-scope-navigation=""
      >
        <div
          className="pf-nav-bar | opacity-0 bg-white rounded-2 font-graphik font-500"
          data-scope-navigation=""
        >
          <a href="/" className="js-fade-lg | pf-nav-name">
            Sayyid F. Ihsan
          </a>
          <ul className="pf-nav-links">
            {links.map(([label, section]) => (
              <li className="js-fade-lg" key={section}>
                <a
                  className="relative inline-block"
                  href={`/?section=${section}`}
                  data-scope-nav-link=""
                >
                  <span
                    className="block overflow-hidden"
                    data-scope-nav-link=""
                  >
                    <span className="relative block" data-scope-nav-link="">
                      <span data-scope-nav-link="">{label}</span>
                      <span
                        className="absolute size-full inset-0 top-full text-[#3B60C5]"
                        aria-hidden="true"
                        data-scope-nav-link=""
                      >
                        {label}
                      </span>
                    </span>
                  </span>
                  <span
                    className="clip -translate-x-[105%]"
                    data-scope-nav-link=""
                  >
                    <span
                      className="underline translate-x-[105%]"
                      data-scope-nav-link=""
                    />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
        <svg className="pf-nav-frame" fill="none" aria-hidden="true">
          <rect
            rx="2"
            stroke="#9C9C9C"
            className="svg"
            data-scope-navigation=""
          />
        </svg>
      </nav>
    </>
  );
}
