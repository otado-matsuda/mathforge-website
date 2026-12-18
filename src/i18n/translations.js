import { createLocalePacks } from './locale-packs.js';

/* ============================================================
   MathForge — Centralized multilingual translations.
   All interface text must go through these dictionaries.
   ============================================================ */

export const translations = {
  en: {
    dir: 'ltr',
    langName: 'English',
    app: {
      name: 'MathForge',
      tagline: 'Premium Mathematical Workspace',
    },
    nav: {
      home: 'Home',
      tools: 'Tools',
      features: 'Features',
      about: 'About',
      profile: 'Profile',
      menu: 'Menu',
      openMenu: 'Open menu',
      closeMenu: 'Close menu',
      language: 'Language',
      localTime: 'Local time',
      articles: 'Articles',
      mathAI: 'Math AI',
      theme: 'Appearance',
      backToHome: 'Back to home',
    },
    themes: {
      label: 'Theme',
      midnight: 'Midnight Black',
      emerald: 'Emerald Black',
      violet: 'Violet Black',
      orange: 'Orange Black',
      'deep-blue': 'Deep Blue',
      graphite: 'Graphite',
      'soft-cream': 'Soft Cream',
      lavender: 'Soft Lavender',
      mint: 'Mint',
      'warm-orange': 'Warm Orange',
      'ice-blue': 'Ice Blue',
      'soft-gray': 'Soft Gray',
    },
    hero: {
      badge: 'Now with six mathematical tools',
      title: 'Mathematics, forged with precision.',
      description:
        'MathForge is a professional mathematical workspace for students, educators, and curious minds — interactive graphing, scientific calculation, and expression tools in one elegant, bilingual interface.',
      ctaPrimary: 'Open Graphing Calculator',
      ctaSecondary: 'Explore tools',
    },
    tools: {
      kicker: 'Mathematical tools',
      title: 'A growing workshop for mathematics',
      subtitle:
        'Every tool is designed as a focused, professional workspace. All six tools are ready to use, with dedicated workspaces for graphing, analysis and geometric construction.',
      actionOpen: 'Open tool',
      actionSoon: 'Coming soon',
      statusAvailable: 'Available',
      statusFuture: 'Planned',
      cards: {
        graphing: {
          title: 'Graphing Calculator',
          description:
            'Plot Cartesian, parametric, polar and trigonometric functions (sin, cos, tan), analyze roots and extrema, and tune parameters with live sliders.',
        },
        scientific: {
          title: 'Scientific Calculator',
          description:
            'A complete scientific calculator with trigonometry, logarithms, powers, roots, constants, DEG/RAD modes and calculation history.',
        },
        analysis: {
          title: 'Mathematical Analysis',
          description:
            'Roots, intercepts, extrema, derivatives, tangent lines, intersections, and domain/range analysis.',
        },
        solver: {
          title: 'Equation Solver',
          description:
            'Solve common algebraic equations with exact roots where possible and a numerical fallback.',
        },
        geometry: {
          title: 'Geometry Tools',
          description:
            'Build precise geometric shapes from dimensions, diagonals and angles; inspect side lengths, diagonals, perimeter and area.',
        },
        matrices: {
          title: 'Matrices & Statistics',
          description:
            'Matrix arithmetic, determinants, inverses, transposes, and descriptive statistics.',
        },
      },
    },
    features: {
      kicker: 'Why MathForge',
      title: 'Built for serious mathematical work',
      subtitle:
        'A careful balance of power, clarity and craft — so the mathematics stays in focus.',
      items: {
        interactive: {
          title: 'Interactive exploration',
          description:
            'Drag, zoom and inspect. Every graph responds immediately so ideas can be tested visually.',
        },
        graphing: {
          title: 'Advanced graphing',
          description:
            'Cartesian, parametric and polar plotting with implicit curves, sliders and analysis tools.',
        },
        scientific: {
          title: 'Scientific calculations',
          description:
            'Trigonometry, logarithms, powers and constants with correct precedence and DEG/RAD support.',
        },
        expressions: {
          title: 'Real expression input',
          description:
            'Type mathematics naturally — fractions, exponents and roots render exactly as written.',
        },
        languages: {
          title: 'Multi-language interface',
          description:
            'Localized interface across ten language and regional options, with correct typography, RTL layout and readable notation.',
        },
        themes: {
          title: 'Customizable appearance',
          description:
            'Twelve carefully tuned themes — from deep darks to a soft cream — remembered across visits.',
        },
        responsive: {
          title: 'Responsive experience',
          description:
            'A consistent, comfortable workspace on desktop, laptop, tablet and mobile.',
        },
      },
    },
    about: {
      kicker: 'About MathForge',
      title: 'A calm place to think with mathematics',
      text1:
        'MathForge was created to make professional mathematical tools feel approachable without becoming simplistic. Every screen is designed around clarity: precise notation, honest feedback, and interfaces that stay out of the way.',
      text2:
        'It runs entirely in your browser — no account, no tracking — and supports ten language and regional options so more people can work in the language they think in.',
      point1: 'Free and private — everything runs locally in your browser.',
      point2: 'Precise mathematical typesetting with KaTeX.',
      point3: 'Built with a modern React + Vite foundation.',
    },
    footer: {
      description:
        'A premium mathematical workspace for students, educators, and everyone who works with mathematics.',
      navigation: 'Navigation',
      toolsTitle: 'Tools',
      copyright: 'All rights reserved.',
      madeWith: 'Crafted with care for mathematics.',
    },
    calculator: {
      title: 'Graphing Calculator',
      subtitle: 'Plot, explore and analyze functions',
      expressionPanel: 'Expressions',
      addExpression: 'Add expression',
      expressionPlaceholder: 'Try y = x^2 − 4',
      expressionLabel: 'Expression',
      delete: 'Delete',
      duplicate: 'Duplicate',
      hide: 'Hide graph',
      show: 'Show graph',
      visible: 'Visible',
      hidden: 'Hidden',
      moveUp: 'Move up',
      moveDown: 'Move down',
      color: 'Graph color',
      rowMenu: 'Expression actions',
      emptyPanel: 'Add an expression to begin plotting.',
      duplicateName: 'Copy',
      parameters: 'Parameters',
      parameterHint: 'Parameters are detected automatically and can be tuned with sliders.',
      resetParameter: 'Reset parameter',
      type: {
        explicit: 'Function',
        vertical: 'Vertical line',
        implicit: 'Implicit curve',
        parametric: 'Parametric curve',
        polar: 'Polar curve',
        piecewise: 'Piecewise function',
      },
      range: 'Range',
      rangeFrom: 'from',
      rangeTo: 'to',
      toolbar: {
        zoomIn: 'Zoom in',
        zoomOut: 'Zoom out',
        resetView: 'Reset view',
        grid: 'Grid',
        axes: 'Axes',
        settings: 'Graph settings',
        export: 'Export graph',
        fullscreen: 'Fullscreen',
        exitFullscreen: 'Exit fullscreen',
      },
      settings: {
        title: 'Graph settings',
        showGrid: 'Show grid lines',
        showAxes: 'Show axes',
        axisLabels: 'Show axis labels',
        snap: 'Snap points to grid',
        lineThickness: 'Line thickness',
        close: 'Close',
      },
      export: {
        png: 'Export as PNG',
        svg: 'Export as SVG',
      },
      geometry: {
        title: 'Geometry',
        pageSubtitle: 'Construct and measure geometric objects on an interactive coordinate plane.',
        select: 'Select / move',
        point: 'Point',
        segment: 'Segment',
        line: 'Line',
        circle: 'Circle',
        polygon: 'Polygon',
        measure: 'Measure distance & slope',
        hintSelect: 'Click on the graph to add a point.',
        hintTwoPoints: 'Click two points on the graph.',
        hintPolygon: 'Click to add vertices; click the first point again (or press Enter) to close.',
        objects: 'Geometric objects',
        empty: 'No geometric objects yet.',
        delete: 'Remove',
        distance: 'Distance',
        slope: 'Slope',
      },
      analysis: {
        title: 'Analysis',
        pageSubtitle: 'Explore roots, extrema, derivatives, intersections, and function behavior.',
        selectExpression: 'Expression',
        run: 'Run',
        clear: 'Clear',
        roots: 'Roots (x-intercepts)',
        yIntercept: 'Y-intercept',
        extrema: 'Local extrema',
        critical: 'Critical points',
        intersections: 'Intersections with other graphs',
        derivative: 'Derivative',
        tangent: 'Tangent line at x =',
        evaluate: 'Evaluate at x =',
        domainRange: 'Domain & range',
        noResults: 'No results found in the visible range.',
        approximate: 'approximate',
        numeric: 'numeric',
        exact: 'exact',
        error: 'Analysis could not be completed.',
        at: 'at',
        localMax: 'local maximum',
        localMin: 'local minimum',
        undefinedAt: 'undefined at',
        visibleWindow: 'Values estimated over the visible window.',
        runFirst: 'Run an analysis to see results here.',
      },
      history: {
        title: 'History',
        recent: 'Recent expressions',
        restore: 'Restore session',
        clear: 'Clear history',
        empty: 'Expressions you add will appear here.',
        restored: 'Session restored.',
      },
      errors: {
        parse: 'Cannot understand this expression',
        eval: 'Evaluation error',
        syntax: 'Syntax error',
        divisionByZero: 'Division by zero',
        domain: 'Outside the function domain',
        unknown: 'Something went wrong with this expression',
        empty: 'Empty expression',
      },
      hints: {
        title: 'Keyboard shortcuts',
        enter: 'Add / confirm expression',
        escape: 'Close dialogs',
        deleteRow: 'Delete focused expression',
        navigate: 'Move between expressions',
      },
    },
    scientific: {
      title: 'Scientific Calculator',
      subtitle: 'Precision calculations with full scientific functions',
      expression: 'Expression',
      result: 'Result',
      placeholder: 'Enter an expression…',
      angleMode: 'Angle mode',
      deg: 'DEG',
      rad: 'RAD',
      history: 'History',
      historyEmpty: 'Calculations you run will appear here.',
      clearHistory: 'Clear history',
      reuse: 'Reuse',
      clear: 'Clear',
      backspace: 'Backspace',
      equals: 'Equals',
      error: {
        invalid: 'Invalid expression',
        division: 'Division by zero',
        domain: 'Math domain error',
        generic: 'Error',
      },
      groups: {
        basic: 'Basic',
        trig: 'Trigonometry',
        functions: 'Functions',
        powers: 'Powers & roots',
        constants: 'Constants',
      },
      keys: {
        sin: 'sin',
        cos: 'cos',
        tan: 'tan',
        cot: 'cot',
        sec: 'sec',
        csc: 'csc',
        asin: 'asin',
        acos: 'acos',
        atan: 'atan',
        acot: 'acot',
        sinh: 'sinh',
        cosh: 'cosh',
        tanh: 'tanh',
        log: 'log',
        ln: 'ln',
        logBase: 'logₐ',
        exp: 'eˣ',
        square: 'x²',
        cube: 'x³',
        power: 'xʸ',
        sqrt: '√',
        cbrt: '∛',
        nthRoot: 'ⁿ√',
        factorial: 'n!',
        abs: '|x|',
        reciprocal: '1/x',
        percent: '%',
        pi: 'π',
        e: 'e',
        phi: 'φ',
        combinations: 'nCr',
        permutations: 'nPr',
        scientificNotation: 'EE',
        modulo: 'mod',
        sign: '±',
        ans: 'Ans',
        parenthesisOpen: '(',
        parenthesisClose: ')',
      },
      keyboardHint: 'Keyboard input supported — type digits and operators, Enter to calculate.',
    },
    common: {
      loading: 'Loading…',
      close: 'Close',
      cancel: 'Cancel',
      apply: 'Apply',
      comingSoon: 'Coming soon',
      futureFeature: 'Planned feature',
      languageSwitch: 'Switch language',
      themeSwitch: 'Switch theme',
    },
  },

  fa: {
    dir: 'rtl',
    langName: 'فارسی',
    app: {
      name: 'مث‌فورج',
      tagline: 'فضای کاری ریاضی حرفه‌ای',
    },
    nav: {
      home: 'خانه',
      tools: 'ابزارها',
      features: 'ویژگی‌ها',
      about: 'درباره ما',
      profile: 'پروفایل',
      menu: 'منو',
      openMenu: 'باز کردن منو',
      closeMenu: 'بستن منو',
      language: 'زبان',
      localTime: 'ساعت محلی',
      articles: 'مقالات',
      mathAI: 'هوش ریاضی',
      theme: 'ظاهر',
      backToHome: 'بازگشت به خانه',
    },
    themes: {
      label: 'پوسته',
      midnight: 'مشکی نیمه‌شب',
      emerald: 'مشکی زمردی',
      violet: 'مشکی بنفش',
      orange: 'مشکی نارنجی',
      'deep-blue': 'آبی عمیق',
      graphite: 'گرافیت',
      'soft-cream': 'کرمی نرم',
      lavender: 'بنفش کم‌رنگ',
      mint: 'نعناعی',
      'warm-orange': 'نارنجی گرم',
      'ice-blue': 'آبی یخی',
      'soft-gray': 'خاکستری نرم',
    },
    hero: {
      badge: 'اکنون با شش ابزار کاربردی ریاضی',
      title: 'ریاضیات، با دقت ساخته‌شده.',
      description:
        'مث‌فورج یک فضای کاری ریاضی حرفه‌ای برای دانش‌آموزان، معلمان و علاقه‌مندان به ریاضی است — گراف‌کشی تعاملی، محاسبات علمی و ابزارهای عبارت، همه در یک رابط دوزبانهٔ یکپارچه.',
      ctaPrimary: 'باز کردن ماشین‌حساب گرافیکی',
      ctaSecondary: 'مشاهدهٔ ابزارها',
    },
    tools: {
      kicker: 'ابزارهای ریاضی',
      title: 'کارگاهی رو به رشد برای ریاضیات',
      subtitle:
        'شش فضای کاری مستقل ریاضی، هرکدام با ابزارها و چیدمان اختصاصی.',
      actionOpen: 'باز کردن ابزار',
      actionSoon: 'به‌زودی',
      statusAvailable: 'موجود',
      statusFuture: 'در برنامه',
      cards: {
        graphing: {
          title: 'ماشین‌حساب گرافیکی',
          description:
            'ترسیم توابع دکارتی، پارامتری، قطبی و مثلثاتی مانند سینوس، کسینوس و تانژانت؛ تحلیل ریشه‌ها و تنظیم پارامترها.',
        },
        scientific: {
          title: 'ماشین‌حساب علمی',
          description:
            'یک ماشین‌حساب علمی کامل با مثلثات، لگاریتم‌ها، توان‌ها، ریشه‌ها، ثابت‌ها، حالت‌های درجه/رادیان و تاریخچهٔ محاسبات.',
        },
        analysis: {
          title: 'تحلیل ریاضی',
          description:
            'رسم تابع‌های چندضابطه‌ای، محدودیت دامنه و برد، مشتق، حد، پیوستگی، یکنوایی، وارون‌پذیری، تقعر، اکسترمم، مماس، انتگرال عددی و مقایسهٔ توابع.',
        },
        solver: {
          title: 'حل‌کنندهٔ معادله',
          description:
            'حل معادلات جبری رایج با ریشه‌های دقیق در صورت امکان و روش عددی کمکی.',
        },
        geometry: {
          title: 'ابزارهای هندسه',
          description:
            'ساخت دقیق شکل‌ها با وارد کردن طول ضلع، قطر و زاویه؛ مشاهدهٔ اندازهٔ ضلع‌ها، قطرها، محیط و مساحت.',
        },
        matrices: {
          title: 'ماتریس‌ها و آمار',
          description:
            'محاسبات ماتریسی، دترمینانت، معکوس، ترانهاده و آمار توصیفی.',
        },
      },
    },
    features: {
      kicker: 'چرا مث‌فورج',
      title: 'ساخته‌شده برای کار جدی ریاضی',
      subtitle:
        'توازنی دقیق میان قدرت، وضوح و ظرافت — تا تمرکز همیشه روی ریاضیات بماند.',
      items: {
        interactive: {
          title: 'کاوش تعاملی',
          description:
            'جابه‌جایی، بزرگ‌نمایی و بررسی. هر گراف بی‌درنگ پاسخ می‌دهد تا ایده‌ها را بصری آزمایش کنید.',
        },
        graphing: {
          title: 'گراف‌کشی پیشرفته',
          description:
            'ترسیم دکارتی، پارامتری و قطبی با منحنی‌های ضمنی، لغزنده‌ها و ابزارهای تحلیل.',
        },
        scientific: {
          title: 'محاسبات علمی',
          description:
            'مثلثات، لگاریتم‌ها، توان‌ها و ثابت‌ها با اولویت‌بندی صحیح و پشتیبانی درجه/رادیان.',
        },
        expressions: {
          title: 'ورودی عبارت واقعی',
          description:
            'ریاضیات را طبیعی بنویسید — کسرها، توان‌ها و ریشه‌ها دقیقاً همان‌طور که نوشته‌اید نمایش داده می‌شوند.',
        },
        languages: {
          title: 'رابط چندزبانه',
          description:
            'پشتیبانی از ده گزینهٔ زبان و منطقه با تایپوگرافی صحیح، چیدمان راست‌به‌چپ و نمادهای خوانا.',
        },
        themes: {
          title: 'ظاهر قابل تنظیم',
          description:
            'دوازده پوستهٔ دقیق — از تیره‌های عمیق تا کرمی نرم — که در بازدیدهای بعدی به‌خاطر سپرده می‌شوند.',
        },
        responsive: {
          title: 'تجربهٔ واکنش‌گرا',
          description:
            'یک فضای کاری یکپارچه و راحت در دسکتاپ، لپ‌تاپ، تبلت و موبایل.',
        },
      },
    },
    about: {
      kicker: 'دربارهٔ مث‌فورج',
      title: 'جایی آرام برای اندیشیدن با ریاضیات',
      text1:
        'مث‌فورج ساخته شده تا ابزارهای ریاضی حرفه‌ای را بدون ساده‌سازی، قابل‌دسترس کند. هر صفحه حول وضوح طراحی شده است: نمادنویسی دقیق، بازخورد صادقانه و رابط‌هایی که کنار می‌روند.',
      text2:
        'همه‌چیز مستقیماً در مرورگر شما اجرا می‌شود — بدون حساب کاربری و بدون ردیابی — و از ده گزینهٔ زبان و منطقه پشتیبانی می‌کند تا افراد بیشتری به زبان دلخواهشان کار کنند.',
      point1: 'رایگان و خصوصی — همه‌چیز محلی در مرورگر شما اجرا می‌شود.',
      point2: 'حروف‌چینی ریاضی دقیق با KaTeX.',
      point3: 'ساخته‌شده بر پایهٔ مدرن React + Vite.',
    },
    footer: {
      description:
        'یک فضای کاری ریاضی حرفه‌ای برای دانش‌آموزان، معلمان و همهٔ کسانی که با ریاضیات سروکار دارند.',
      navigation: 'پیوندها',
      toolsTitle: 'ابزارها',
      copyright: 'تمامی حقوق محفوظ است.',
      madeWith: 'با دقت برای ریاضیات ساخته شده است.',
    },
    calculator: {
      title: 'ماشین‌حساب گرافیکی',
      subtitle: 'ترسیم، کاوش و تحلیل توابع',
      expressionPanel: 'عبارت‌ها',
      addExpression: 'افزودن عبارت',
      expressionPlaceholder: 'مثال: y = x^2 − 4',
      expressionLabel: 'عبارت',
      delete: 'حذف',
      duplicate: 'تکثیر',
      hide: 'پنهان کردن گراف',
      show: 'نمایش گراف',
      visible: 'نمایان',
      hidden: 'پنهان',
      moveUp: 'انتقال به بالا',
      moveDown: 'انتقال به پایین',
      color: 'رنگ گراف',
      rowMenu: 'عملیات عبارت',
      emptyPanel: 'برای شروع ترسیم، یک عبارت اضافه کنید.',
      duplicateName: 'کپی',
      parameters: 'پارامترها',
      parameterHint: 'پارامترها به‌صورت خودکار شناسایی می‌شوند و با لغزنده قابل تنظیم‌اند.',
      resetParameter: 'بازنشانی پارامتر',
      type: {
        explicit: 'تابع',
        vertical: 'خط عمودی',
        implicit: 'منحنی ضمنی',
        parametric: 'منحنی پارامتری',
        polar: 'منحنی قطبی',
        piecewise: 'تابع پاره‌ای',
      },
      range: 'بازه',
      rangeFrom: 'از',
      rangeTo: 'تا',
      toolbar: {
        zoomIn: 'بزرگ‌نمایی',
        zoomOut: 'کوچک‌نمایی',
        resetView: 'بازنشانی نما',
        grid: 'شبکه',
        axes: 'محورها',
        settings: 'تنظیمات گراف',
        export: 'خروجی گراف',
        fullscreen: 'تمام‌صفحه',
        exitFullscreen: 'خروج از تمام‌صفحه',
      },
      settings: {
        title: 'تنظیمات گراف',
        showGrid: 'نمایش خطوط شبکه',
        showAxes: 'نمایش محورها',
        axisLabels: 'نمایش برچسب محورها',
        snap: 'چسباندن نقاط به شبکه',
        lineThickness: 'ضخامت خط',
        close: 'بستن',
      },
      export: {
        png: 'خروجی PNG',
        svg: 'خروجی SVG',
      },
      geometry: {
        title: 'هندسه',
        pageSubtitle: 'ساخت و اندازه‌گیری اشیای هندسی روی صفحهٔ مختصات تعاملی.',
        select: 'انتخاب / جابه‌جایی',
        point: 'نقطه',
        segment: 'پاره‌خط',
        line: 'خط',
        circle: 'دایره',
        polygon: 'چندضلعی',
        measure: 'اندازه‌گیری فاصله و شیب',
        hintSelect: 'روی گراف کلیک کنید تا نقطه‌ای اضافه شود.',
        hintTwoPoints: 'دو نقطه روی گراف انتخاب کنید.',
        hintPolygon: 'برای افزودن رأس کلیک کنید؛ برای بستن، روی نقطهٔ اول (یا Enter) بزنید.',
        objects: 'اشیای هندسی',
        empty: 'هنوز شیء هندسی‌ای وجود ندارد.',
        delete: 'حذف',
        distance: 'فاصله',
        slope: 'شیب',
      },
      analysis: {
        title: 'تحلیل ریاضی',
        pageSubtitle: 'بررسی ریشه‌ها، اکسترمم‌ها، مشتق، نقاط برخورد و رفتار تابع.',
        selectExpression: 'عبارت',
        run: 'اجرا',
        clear: 'پاک کردن',
        roots: 'ریشه‌ها (برخورد با محور x)',
        yIntercept: 'برخورد با محور y',
        extrema: 'نقاط بیشینه و کمینهٔ محلی',
        critical: 'نقاط بحرانی',
        intersections: 'برخورد با سایر گراف‌ها',
        derivative: 'مشتق',
        tangent: 'خط مماس در x =',
        evaluate: 'مقداردهی در x =',
        domainRange: 'دامنه و برد',
        noResults: 'در بازهٔ نمایان نتیجه‌ای یافت نشد.',
        approximate: 'تقریبی',
        numeric: 'عددی',
        exact: 'دقیق',
        error: 'تحلیل قابل تکمیل نیست.',
        at: 'در',
        localMax: 'بیشینهٔ محلی',
        localMin: 'کمینهٔ محلی',
        undefinedAt: 'تعریف‌نشده در',
        visibleWindow: 'مقادیر روی پنجرهٔ نمایان تخمین زده شده‌اند.',
        runFirst: 'برای دیدن نتایج، یک تحلیل اجرا کنید.',
      },
      history: {
        title: 'تاریخچه',
        recent: 'عبارت‌های اخیر',
        restore: 'بازیابی نشست',
        clear: 'پاک کردن تاریخچه',
        empty: 'عبارت‌هایی که اضافه کنید اینجا نمایش داده می‌شوند.',
        restored: 'نشست بازیابی شد.',
      },
      errors: {
        parse: 'این عبارت قابل درک نیست',
        eval: 'خطای محاسبه',
        syntax: 'خطای نحوی',
        divisionByZero: 'تقسیم بر صفر',
        domain: 'خارج از دامنهٔ تابع',
        unknown: 'خطای ناشناخته در این عبارت',
        empty: 'عبارت خالی',
      },
      hints: {
        title: 'میان‌برهای صفحه‌کلید',
        enter: 'افزودن / تأیید عبارت',
        escape: 'بستن پنجره‌ها',
        deleteRow: 'حذف عبارتِ انتخاب‌شده',
        navigate: 'جابه‌جایی بین عبارت‌ها',
      },
    },
    scientific: {
      title: 'ماشین‌حساب علمی',
      subtitle: 'محاسبات دقیق با تمام توابع علمی',
      expression: 'عبارت',
      result: 'نتیجه',
      placeholder: 'یک عبارت وارد کنید…',
      angleMode: 'حالت زاویه',
      deg: 'درجه',
      rad: 'رادیان',
      history: 'تاریخچه',
      historyEmpty: 'محاسباتی که انجام دهید اینجا نمایش داده می‌شوند.',
      clearHistory: 'پاک کردن تاریخچه',
      reuse: 'استفادهٔ مجدد',
      clear: 'پاک کردن',
      backspace: 'حذف',
      equals: 'محاسبه',
      error: {
        invalid: 'عبارت نامعتبر',
        division: 'تقسیم بر صفر',
        domain: 'خطای دامنهٔ ریاضی',
        generic: 'خطا',
      },
      groups: {
        basic: 'پایه',
        trig: 'مثلثات',
        functions: 'توابع',
        powers: 'توان‌ها و ریشه‌ها',
        constants: 'ثابت‌ها',
      },
      keys: {
        sin: 'sin',
        cos: 'cos',
        tan: 'tan',
        cot: 'cot',
        sec: 'sec',
        csc: 'csc',
        asin: 'asin',
        acos: 'acos',
        atan: 'atan',
        acot: 'acot',
        sinh: 'sinh',
        cosh: 'cosh',
        tanh: 'tanh',
        log: 'log',
        ln: 'ln',
        logBase: 'logₐ',
        exp: 'eˣ',
        square: 'x²',
        cube: 'x³',
        power: 'xʸ',
        sqrt: '√',
        cbrt: '∛',
        nthRoot: 'ⁿ√',
        factorial: 'n!',
        abs: '|x|',
        reciprocal: '۱/x',
        percent: '٪',
        pi: 'π',
        e: 'e',
        phi: 'φ',
        combinations: 'nCr',
        permutations: 'nPr',
        scientificNotation: 'EE',
        modulo: 'mod',
        sign: '±',
        ans: 'Ans',
        parenthesisOpen: '(',
        parenthesisClose: ')',
      },
      keyboardHint: 'ورودی صفحه‌کلید پشتیبانی می‌شود — اعداد و عملگرها را تایپ کنید و Enter را بزنید.',
    },
    common: {
      loading: 'در حال بارگذاری…',
      close: 'بستن',
      cancel: 'انصراف',
      apply: 'اعمال',
      comingSoon: 'به‌زودی',
      futureFeature: 'ویژگی آینده',
      languageSwitch: 'تغییر زبان',
      themeSwitch: 'تغییر پوسته',
    },
  },
};

translations.en.matrix = {
  eyebrow:'MATHFORGE / LINEAR ALGEBRA', row:'row', column:'column',
  title:'Matrices & Statistics', subtitle:'Perform matrix operations and descriptive statistics in one workspace.',
  matrixA:'Matrix A', matrixB:'Matrix B', operation:'Operation', calculate:'Calculate',
  insertMatrix:'Insert matrix', chooseSize:'Choose rows and columns', sizeHint:'Select the bottom-right cell of the desired size.',
  selectedSize:'Selected size', stats:'Descriptive statistics', dataset:'Data (comma-separated)', analyze:'Analyze data',
  add:'Add', subtract:'Subtract', multiply:'Multiply', transpose:'Transpose A', determinant:'Determinant A', inverse:'Inverse A',
  count:'Count', mean:'Mean', median:'Median', mode:'Mode', min:'Minimum', max:'Maximum', range:'Range',
  variance:'Population variance', deviation:'Population standard deviation',
  invalid:'Invalid input. Fill every matrix cell with a number.', shape:'Matrix dimensions are incompatible for this operation.',
  square:'This operation requires a square matrix.', singular:'This matrix is singular and has no inverse.',
  number:'Every cell must contain a finite number.', sizeError:'Maximum matrix size is 10×10.',
  footer:'Matrices are processed as two-dimensional JSON arrays; the cell editor makes numeric entry easier. Variance and standard deviation are calculated for the full population.'
};
translations.fa.matrix = {
  eyebrow:'MATHFORGE / جبر خطی', row:'سطر', column:'ستون',
  title:'ماتریس‌ها و آمار', subtitle:'عملیات ماتریسی و آمار توصیفی را در یک فضای کاری انجام دهید.',
  matrixA:'ماتریس A', matrixB:'ماتریس B', operation:'عملیات', calculate:'محاسبه',
  insertMatrix:'درج ماتریس', chooseSize:'تعداد سطر و ستون را انتخاب کنید', sizeHint:'روی خانهٔ آخرِ محدودهٔ موردنظر بزنید.',
  selectedSize:'ابعاد انتخاب‌شده', stats:'آمار توصیفی', dataset:'داده‌ها (با ویرگول جدا کنید)', analyze:'تحلیل داده‌ها',
  add:'جمع', subtract:'تفریق', multiply:'ضرب', transpose:'ترانهادهٔ A', determinant:'دترمینان A', inverse:'معکوس A',
  count:'تعداد', mean:'میانگین', median:'میانه', mode:'نما', min:'کمینه', max:'بیشینه', range:'دامنه',
  variance:'واریانس جامعه', deviation:'انحراف معیار جامعه',
  invalid:'ورودی نامعتبر است. همهٔ خانه‌های ماتریس را با عدد پر کنید.', shape:'ابعاد ماتریس‌ها برای این عملیات سازگار نیست.',
  square:'این عملیات به ماتریس مربعی نیاز دارد.', singular:'این ماتریس معکوس‌پذیر نیست.',
  number:'همهٔ خانه‌ها باید عدد متناهی داشته باشند.', sizeError:'حداکثر اندازهٔ ماتریس ۱۰×۱۰ است.',
  footer:'ماتریس‌ها به‌صورت آرایهٔ دوبعدی JSON پردازش می‌شوند؛ رابط خانه‌ای، ورود اعداد را ساده‌تر می‌کند. واریانس و انحراف معیار بر اساس کل جامعه محاسبه می‌شوند.'
};
translations.en.solver = {
  eyebrow:'MATHFORGE / ALGEBRA',
  title:'Equation Solver', subtitle:'Find equation roots symbolically and numerically.',
  equation:'Equation', solve:'Solve equation', examples:'Examples', roots:'Solutions',
  noRoots:'No roots were detected in the scanned interval.', exact:'Symbolic', approximate:'Approximate',
  format:'Enter an equation with one equals sign, for example 2x + 3 = 7.',
  note:'Numerical fallback scans for roots in the interval −100 to 100.',
  prompt:'Enter an equation and select Solve.'
};
translations.fa.solver = {
  eyebrow:'MATHFORGE / جبر',
  title:'حل‌کننده معادله', subtitle:'ریشه‌های معادلات را به‌صورت نمادین و عددی پیدا کنید.',
  equation:'معادله', solve:'حل معادله', examples:'نمونه‌ها', roots:'پاسخ‌ها',
  noRoots:'در بازه بررسی‌شده ریشه‌ای پیدا نشد.', exact:'نمادین', approximate:'تقریبی',
  format:'معادله را با یک علامت مساوی وارد کنید؛ مثلاً 2x + 3 = 7.',
  note:'حل عددی فقط ریشه‌های قابل تشخیص در بازهٔ −۱۰۰ تا ۱۰۰ را پیدا می‌کند.',
  prompt:'یک معادله وارد کنید و دکمهٔ حل را بزنید.'
};
translations.en.geometryPage = {
  eyebrow:'GEOMETRY WORKSPACE', title:'Precision geometry builder',
  subtitle:'Enter dimensions or angles. The shape, side lengths and measurements update live.',
  shape:'Construction method', diagonal:'Diagonal + angle', dimensions:'Width + height', circle:'Circle',
  diagonalLength:'Diagonal length', angle:'Diagonal angle to horizontal side', width:'Width', height:'Height',
  radius:'Radius', unit:'Measurement unit', drawing:'Geometry preview', perimeter:'Perimeter', area:'Area',
  diagonalLabel:'Diagonal', side:'Side', invalid:'Values must be valid positive numbers.',
  rectangle:'Rectangle', circleName:'Circle', note:'In diagonal mode, both diagonals are drawn and intersect at the rectangle center.',
  reset:'Reset'
};
translations.fa.geometryPage = {
  eyebrow:'کارگاه هندسه', title:'رسم دقیق شکل‌های هندسی',
  subtitle:'ابعاد یا زاویه‌ها را وارد کن؛ شکل، اندازه ضلع‌ها و محاسبات به‌صورت زنده به‌روزرسانی می‌شوند.',
  shape:'روش تعریف شکل', diagonal:'قطر و زاویه', dimensions:'طول و عرض', circle:'دایره',
  diagonalLength:'طول قطر', angle:'زاویه قطر با ضلع افقی', width:'عرض', height:'ارتفاع',
  radius:'شعاع', unit:'واحد اندازه‌گیری', drawing:'پیش‌نمایش هندسی', perimeter:'محیط', area:'مساحت',
  diagonalLabel:'قطر', side:'ضلع', invalid:'مقادیر باید عددی و مثبت باشند.',
  rectangle:'مستطیل', circleName:'دایره', note:'در حالت قطر و زاویه، دو قطر مستطیل رسم می‌شوند و از مرکز یکدیگر را قطع می‌کنند.',
  reset:'بازنشانی'
};
translations.en.mathAI = {
  eyebrow:'MATHFORGE / AI', title:'Coming Soon',
  description:'MathForge AI is being prepared. We are working on a more reliable and useful mathematics experience.',
  back:'Back to home'
};
translations.fa.mathAI = {
  eyebrow:'MATHFORGE / هوش مصنوعی', title:'به‌زودی',
  description:'فضای هوشمند ریاضی MathForge در حال آماده‌سازی است. به‌زودی با تجربه‌ای دقیق‌تر و کاربردی‌تر برمی‌گردد.',
  back:'بازگشت به صفحهٔ اصلی'
};

translations.en.analysisLab = {
  noResult:'No result found in this interval.', exact:'Symbolic / exact', numeric:'Numerical approximation',
  branch:'Branch', branchDerivativeUnavailable:'Symbolic derivative unavailable for this branch.',
  piecewiseDerivative:'Piecewise derivative', functionDerivative:'Function derivative',
  symbolicFailed:'Symbolic differentiation failed for this expression.', roots:'Roots',
  increasing:'Increasing', decreasing:'Decreasing', monotonicity:'Monotonicity',
  noStableMonotonic:'No stable monotonic interval detected.',
  invertibilityDomain:'Invertibility on selected domain',
  invertibleYes:'Yes. It is strictly monotonic on the selected interval, so it is one-to-one there.',
  invertibleNo:'Not established: the numerical strict-monotonicity test did not pass.',
  functionComparison:'Function comparison', selectSecondFunction:'Select a second function.',
  compareFunctions:'Compare functions', limitAt:'Limit at x = {x}',
  limitUnknown:'does not exist / inconclusive', left:'Left', right:'Right',
  continuityAt:'Continuity at x = {x}',
  continuousYes:'The function appears continuous in this numerical check.',
  continuousNo:'The function is discontinuous here or the numerical test is inconclusive.',
  definiteIntegral:'Definite integral',
  integralUndefined:'The function is undefined in this interval; numerical integration was stopped.',
  integralSimpson:'Definite integral (Simpson method)',
  concaveUp:'Concave up', concaveDown:'Concave down', concavity:'Concavity',
  addFunction:'Add a function such as y = x^2 to begin.',
  labTitle:'Calculus Lab', primaryFunction:'Primary function',
  domainRangeRestrictions:'Domain & range restrictions', domainMin:'Domain min', domainMax:'Domain max',
  rangeMin:'Range min', rangeMax:'Range max', unbounded:'Unbounded',
  applyLimits:'Apply limits',
  piecewiseSyntax:'Piecewise syntax: y = x^2 (x < 0), 2*x (x >= 0).',
  derivative:'Derivative', monotonicityButton:'Monotonicity', invertibilityButton:'Invertibility',
  numericalLimit:'Numerical limit', continuity:'Continuity', concavityButton:'Concavity',
  definiteIntegralButton:'Definite integral', extrema:'Extrema', maximum:'Maximum', minimum:'Minimum', extremaButton:'Extrema',
  tangentLine:'Tangent line', tangent:'Tangent',
  compareWithAnother:'Compare with another function', chooseSecond:'Choose second function',
  whichGreater:'Which is greater?', whatIsInvertible:'What does invertible mean?',
  close:'Close', functionInvertibility:'Function invertibility',
  invertibilityExplanation:'A function is invertible on a specified domain when every output comes from exactly one input: it is one-to-one. The horizontal-line test says every horizontal line intersects the graph at most once. Strict increase or strict decrease on an interval is sufficient for one-to-one behavior.',
  numericalApproximationNote:'This tool samples monotonicity numerically. Its result is an approximation, not a symbolic proof.',
  gotIt:'Got it', analysisResults:'Analysis results', clear:'Clear',
  emptyResults:'Run an analysis to see results here.'
};
translations.fa.analysisLab = {
  noResult:'در این بازه نتیجه‌ای پیدا نشد.', exact:'نمادین / دقیق', numeric:'تقریبی / عددی',
  branch:'ضابطه', branchDerivativeUnavailable:'مشتق این ضابطه به‌صورت نمادین در دسترس نیست.',
  piecewiseDerivative:'مشتق تابع چندضابطه‌ای', functionDerivative:'مشتق تابع',
  symbolicFailed:'مشتق نمادین محاسبه نشد؛ از تحلیل عددی استفاده کن.', roots:'ریشه‌ها',
  increasing:'صعودی', decreasing:'نزولی', monotonicity:'یکنوایی تابع',
  noStableMonotonic:'در این بازه، یکنوایی با اطمینان تشخیص داده نشد.',
  invertibilityDomain:'وارون‌پذیری روی دامنهٔ انتخاب‌شده',
  invertibleYes:'بله؛ تابع در این بازه اکیداً یکنوا است و بنابراین یک‌به‌یک است.',
  invertibleNo:'خیر یا قابل‌اثبات نیست؛ آزمون عددی یکنوایی اکید برقرار نشد.',
  functionComparison:'مقایسهٔ توابع', selectSecondFunction:'یک تابع دوم انتخاب کن.',
  compareFunctions:'مقایسهٔ نمودارها', limitAt:'حد در x = {x}',
  limitUnknown:'وجود ندارد / نامشخص', left:'حد چپ', right:'حد راست',
  continuityAt:'پیوستگی در x = {x}',
  continuousYes:'در این آزمون عددی، تابع پیوسته به نظر می‌رسد.',
  continuousNo:'تابع در این نقطه ناپیوسته است یا آزمون عددی نتیجهٔ قطعی نمی‌دهد.',
  definiteIntegral:'انتگرال معین',
  integralUndefined:'تابع در این بازه پیوسته/تعریف‌شده نیست؛ انتگرال عددی انجام نشد.',
  integralSimpson:'انتگرال معین (روش سیمپسون)',
  concaveUp:'مقعر به بالا', concaveDown:'مقعر به پایین', concavity:'تقعر تابع',
  addFunction:'برای شروع، یک تابع مثل y = x^2 اضافه کن.',
  labTitle:'آزمایشگاه حسابان', primaryFunction:'تابع اصلی',
  domainRangeRestrictions:'محدودیت دامنه و برد', domainMin:'دامنه از', domainMax:'دامنه تا',
  rangeMin:'برد از', rangeMax:'برد تا', unbounded:'بدون محدودیت',
  applyLimits:'اعمال محدودیت',
  piecewiseSyntax:'برای تابع چندضابطه‌ای از قالب y = x^2 (x < 0), 2*x (x >= 0) استفاده کن.',
  derivative:'مشتق', monotonicityButton:'یکنوایی', invertibilityButton:'وارون‌پذیری',
  numericalLimit:'حد عددی', continuity:'پیوستگی', concavityButton:'تقعر',
  definiteIntegralButton:'انتگرال معین', extrema:'نقاط اکسترمم', maximum:'بیشینه', minimum:'کمینه', extremaButton:'بیشینه و کمینه',
  tangentLine:'خط مماس', tangent:'خط مماس',
  compareWithAnother:'مقایسه با تابع دیگر', chooseSecond:'انتخاب تابع دوم',
  whichGreater:'کدام بالاتر است؟', whatIsInvertible:'وارون‌پذیری چیست؟',
  close:'بستن', functionInvertibility:'وارون‌پذیری تابع',
  invertibilityExplanation:'یک تابع روی دامنهٔ مشخص وارون‌پذیر است اگر هر خروجی دقیقاً از یک ورودی به‌دست بیاید؛ یعنی تابع یک‌به‌یک باشد. آزمون خط افقی می‌گوید هر خط افقی نمودار را حداکثر یک‌بار قطع کند. اکیداً صعودی یا اکیداً نزولی بودن روی یک بازه، شرط کافی برای یک‌به‌یک بودن است.',
  numericalApproximationNote:'این ابزار یکنوایی را به‌صورت عددی نمونه‌برداری می‌کند؛ نتیجهٔ آن یک بررسی تقریبی است، نه اثبات نمادین.',
  gotIt:'متوجه شدم', analysisResults:'نتایج تحلیل', clear:'پاک کردن',
  emptyResults:'یک ابزار را اجرا کن تا نتیجه اینجا نمایش داده شود.'
};
translations.en.calculator.trigHintsTitle = 'Trigonometric functions';
translations.en.calculator.trigHintsText = 'Trigonometric inputs use radians. Convert degrees with (x*pi/180).';
translations.en.calculator.trigExample = 'Example: y = sin(x), y = 2*cos(3*x), y = tan(x)';
translations.fa.calculator.trigHintsTitle = 'توابع مثلثاتی';
translations.fa.calculator.trigHintsText = 'توابع مثلثاتی با ورودی رادیان محاسبه می‌شوند. برای درجه از (x*pi/180) استفاده کن.';
translations.fa.calculator.trigExample = 'مثال: y = sin(x)، y = 2*cos(3*x)، y = tan(x)';

Object.assign(translations, createLocalePacks(translations.en));

function createEnglishRegionalVariant(source, replacements) {
  if (typeof source === 'string') {
    return replacements.reduce((value, [from, to]) => value.replaceAll(from, to), source);
  }
  if (Array.isArray(source)) return source.map((item) => createEnglishRegionalVariant(item, replacements));
  if (source && typeof source === 'object') {
    return Object.fromEntries(Object.entries(source).map(([key, value]) => [key, createEnglishRegionalVariant(value, replacements)]));
  }
  return source;
}
translations['en-GB'] = createEnglishRegionalVariant(translations.en, [
  ['Graph color', 'Graph colour'], ['Color', 'Colour'], ['color', 'colour'],
  ['Analyze', 'Analyse'], ['analyze', 'analyse'], ['analyzing', 'analysing'],
]);
translations['en-AU'] = createEnglishRegionalVariant(translations.en, [
  ['Graph color', 'Graph colour'], ['Color', 'Colour'], ['color', 'colour'],
  ['Analyze', 'Analyse'], ['analyze', 'analyse'], ['analyzing', 'analysing'],
]);

export const LANGUAGES = [
  { code: 'en-US', label: 'English (US)', dir: 'ltr' },
  { code: 'en-GB', label: 'English (UK)', dir: 'ltr' },
  { code: 'es-ES', label: 'Spanish', dir: 'ltr' },
  { code: 'de-DE', label: 'German', dir: 'ltr' },
  { code: 'cs-CZ', label: 'Czech', dir: 'ltr' },
  { code: 'ru-RU', label: 'Russian', dir: 'ltr' },
  { code: 'tr-TR', label: 'Turkish', dir: 'ltr' },
  { code: 'fa-IR', label: 'Persian', dir: 'rtl' },
  { code: 'en-AU', label: 'Australian English', dir: 'ltr' },
  { code: 'ar', label: 'Arabic', dir: 'rtl' },
];

export const THEMES = [
  { id: 'midnight', group: 'dark' },
  { id: 'emerald', group: 'dark' },
  { id: 'violet', group: 'dark' },
  { id: 'orange', group: 'dark' },
  { id: 'deep-blue', group: 'dark' },
  { id: 'graphite', group: 'dark' },
  { id: 'soft-cream', group: 'light' },
  { id: 'lavender', group: 'light' },
  { id: 'mint', group: 'light' },
  { id: 'warm-orange', group: 'light' },
  { id: 'ice-blue', group: 'light' },
  { id: 'soft-gray', group: 'light' },
];
