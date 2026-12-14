export function Seedling() {
  return <>
    <span className="shimmers" aria-hidden="true">
      {Array.from({length:6},(_,i)=><i key={i}/>)}
    </span>
    <svg viewBox="0 0 220 170" className="seed-art" aria-hidden="true">
      <defs>
        <linearGradient id="stem" x2="0" y2="1">
          <stop stopColor="#96e952"/><stop offset=".44" stopColor="#69bf22"/>
          <stop offset="1" stopColor="#74b336" stopOpacity="0"/>
        </linearGradient>
        <linearGradient id="leaf" x1=".45" y1="0" x2=".2" y2="1">
          <stop stopColor="#c8ff7d"/><stop offset=".18" stopColor="#97eb46"/>
          <stop offset=".6" stopColor="#72ce22"/><stop offset="1" stopColor="#3e9718"/>
        </linearGradient>
        <linearGradient id="bud" x2=".15" y2="1">
          <stop stopColor="#b4fa61"/><stop offset=".48" stopColor="#79d525"/>
          <stop offset="1" stopColor="#389c0d"/>
        </linearGradient>
        <linearGradient id="vein">
          <stop stopColor="#eaff9c" stopOpacity="0"/><stop offset=".65" stopColor="#eaff9c" stopOpacity=".64"/>
          <stop offset="1" stopColor="#eaff9c" stopOpacity=".1"/>
        </linearGradient>
      </defs>
      <path fill="url(#stem)" d="M105 75C89 110 113 134 106 168H121C126 133 96 110 112 76Z"/>
      <g className="leaf-left">
        <path fill="url(#leaf)" d="M107 84C58 103 49 42 9 26Q3 23 10 20C56 2 117 18 107 84"/>
        <path fill="#dfff95" opacity=".67" d="M8 23Q21 14 49 15C90 16 109 45 108 78C101 28 68 10 8 23"/>
        <path fill="url(#vein)" d="M25 23Q89 23 108 85Q90 46 25 23"/>
      </g>
      <g className="leaf-right">
        <path fill="url(#bud)" d="M106 83C126 30 169 76 208 48Q214 43 211 53C199 101 139 133 106 83"/>
        <path fill="#dcff9b" opacity=".76" d="M106 83C127 28 166 78 211 46C173 85 134 40 106 83"/>
        <path fill="url(#vein)" d="M106 84C133 58 142 88 185 69C152 94 128 66 106 84"/>
      </g>
    </svg>
  </>;
}
