// The same seeded drawing supplies the profile, contact sheet, clipboard and saved PNG.
// Always return a complete, opaque square. Keep the subject inside a circular crop.
(() => {
  "use strict";

  // Ink, shade, steel, sky, paper, sunset, sunlit rim and a deep warm tone.
  const palettes = [
    ["#08192f", "#123452", "#246892", "#83c6ea", "#f1f7f8", "#f47935", "#ffd585", "#9f3c29"],
    ["#171b3f", "#343465", "#7063a3", "#b3b9ef", "#fff6ee", "#fc7054", "#ffcb91", "#ab4367"],
    ["#062739", "#12525a", "#208991", "#8ad8c8", "#f0f9ec", "#f67642", "#ffdb88", "#ae4338"],
    ["#151f3e", "#2d4271", "#5077a6", "#91cfe0", "#fff0dc", "#e65a4e", "#ffb476", "#953553"],
    ["#292046", "#4c3267", "#92548c", "#eca8ba", "#fff4de", "#fb7652", "#ffdb78", "#952d5a"],
    ["#092236", "#143e61", "#3775aa", "#a5dcf4", "#f6f2e8", "#eca038", "#ffe4a2", "#be492c"],
    ["#0a2030", "#243959", "#496299", "#91aeec", "#e9f6ff", "#eb6651", "#ffc68c", "#9d3653"],
    ["#12263c", "#2c5162", "#598889", "#b9ddcb", "#fff6db", "#e8622f", "#ffca58", "#9e3d1e"],
  ];
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  const roll = (r, min, max) => Math.floor(r() * (max - min + 1)) + min;
  const round = (x) => Math.round(10 * x) / 10;
  const seq = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
  const rect = (c, x = 0, y = 0, w = 256, h = 256, a = 1) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" opacity="${a}"/>`;
  const dot = (x, y, r, c, a = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${a}"/>`;
  const path = (d, c, a = 1) => `<path d="${d}" fill="${c}" opacity="${a}"/>`;
  const line = (d, c, w = 1, a = 1) =>
    `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" opacity="${a}"/>`;
  const paintRef = (id) => `url(#${id})`;
  const group = (tr, s) => `<g transform="${tr}">${s}</g>`;
  const rotate = (a, s) => group(`rotate(${a} 128 128)`, s);
  const stops = (colors) =>
    colors
      .map((entry, i) => {
        const [color, offset, alpha = 1] = Array.isArray(entry) ? entry : [entry, i / (colors.length - 1)];
        return `<stop offset="${offset}" stop-color="${color}" stop-opacity="${alpha}"/>`;
      })
      .join("");
  const grad = (id, colors, coords = 'x1="0" x2="0" y1="0" y2="1"') =>
    `<defs><linearGradient id="${id}" ${coords}>${stops(colors)}</linearGradient></defs>`;
  const glow = (id, colors, x = 0.5, y = 0.5, r = 0.5) =>
    `<defs><radialGradient id="${id}" cx="${x}" cy="${y}" r="${r}">${stops(colors)}</radialGradient></defs>`;
  const stars = (r, n, high) =>
    seq(n, () =>
      dot(
        roll(r, 2, 254),
        roll(r, 2, high),
        round(0.35 + r() ** 4 * 1.15),
        "#fff8e2",
        round(0.22 + 0.73 * r())
      )
    );
  const glint = (x, y, s, c) =>
    group(
      `translate(${x} ${y}) scale(${s})`,
      path("M0 -1Q.06 -.07 .8 0Q.06 .07 0 1Q-.06 .07 -.8 0Q-.06 -.07 0 -1Z", c)
    );
  const disc = (x, y, rad, offset, color, w = 1) =>
    `<circle cx="${x}" cy="${y}" r="${rad + offset}" stroke="${color}" fill="none" stroke-width="${w}"/>`;

  // Uppercase outlines from the bundled Albert Sans and Big Shoulders Stencil.
  // Path outlines keep letter widths and alignment stable in a standalone SVG.
  const lettering = [
    {
      A: [1097, "M572 806H522L240 0H0L363 1000H735L1097 0H857ZM252 404H835V209H252Z"],
      B: [
        846,
        "M588 702Q588 756 554 781Q520 806 457 806H232V600H455Q518 600 553 625Q588 650 588 702ZM0 0V1000H500Q604 1000 675 967Q747 933 785 874Q822 815 822 736Q822 669 798 624Q773 579 729 553Q684 527 627 518V507Q697 498 745 469Q794 440 820 391Q846 341 846 273Q846 191 807 130Q769 69 696 34Q622 0 516 0ZM232 194H477Q541 194 577 222Q613 251 613 305Q613 361 575 389Q538 417 473 417H232Z",
      ],
      C: [
        969,
        "M0 500Q0 612 37 705Q74 799 141 867Q208 936 301 973Q393 1010 504 1010Q668 1010 788 929Q908 849 961 706L762 659Q735 714 696 748Q657 783 608 799Q560 815 505 815Q421 815 360 774Q298 733 265 662Q232 591 232 500Q232 408 265 337Q298 266 360 226Q421 185 505 185Q561 185 611 202Q662 219 704 258Q746 297 775 362L969 318Q915 160 794 75Q672 -10 504 -10Q393 -10 301 27Q208 64 141 132Q74 200 37 294Q0 387 0 500Z",
      ],
      D: [
        925,
        "M398 1000Q559 1000 677 937Q795 875 860 762Q925 649 925 499Q925 351 860 238Q795 126 677 63Q559 0 398 0H0V1000ZM385 194Q529 194 609 276Q689 358 689 499Q689 642 609 724Q529 806 385 806H232V194Z",
      ],
      E: [736, "M736 806H232V598H608V416H232V194H736V0H0V1000H736Z"],
      F: [736, "M0 1000H736V806H232V598H608V416H232V0H0Z"],
      G: [
        981,
        "M753 675Q714 747 653 780Q593 813 516 813Q435 813 372 772Q308 731 272 660Q236 589 236 500Q236 406 271 336Q306 265 372 226Q437 187 526 187Q579 187 624 206Q669 224 704 257Q740 290 764 332V386H514V569H981V285Q946 209 881 142Q816 74 723 32Q630 -10 511 -10Q398 -10 305 27Q211 64 143 133Q74 201 37 295Q0 388 0 500Q0 611 37 705Q74 799 142 867Q210 936 303 973Q396 1010 508 1010Q615 1010 708 976Q800 943 868 880Q937 817 970 729Z",
      ],
      H: [861, "M0 1000H232V604H629V1000H861V0H629V410H232V0H0Z"],
      I: [232, "M0 1000H232V0H0Z"],
      J: [
        656,
        "M424 1000H656V317Q656 212 614 139Q572 66 498 28Q423 -10 326 -10Q199 -10 113 52Q27 114 0 233L210 278Q216 248 232 227Q248 205 270 195Q293 184 319 184Q350 184 374 199Q398 213 411 241Q424 268 424 305Z",
      ],
      K: [910, "M0 1000H232V604H299L619 1000H896L501 509L910 0H620L299 410H232V0H0Z"],
      L: [670, "M232 1000V194H670V0H0V1000Z"],
      M: [1119, "M232 0H0V1000H272L560 301L847 1000H1119V0H887V595L653 0H466L232 595Z"],
      N: [858, "M858 1000V0H624L232 632V0H0V1000H234L626 365V1000Z"],
      O: [
        1026,
        "M513 -10Q406 -10 313 27Q221 64 150 132Q80 200 40 294Q0 387 0 500Q0 613 40 706Q80 800 150 868Q221 936 313 973Q406 1010 513 1010Q620 1010 713 973Q806 936 876 868Q946 800 986 706Q1026 613 1026 500Q1026 387 986 294Q946 200 876 132Q805 64 712 27Q620 -10 513 -10ZM513 188Q595 188 658 228Q720 268 755 339Q790 409 790 500Q790 592 755 662Q720 732 658 772Q595 812 513 812Q429 812 367 772Q305 732 270 662Q236 592 236 500Q236 409 270 339Q305 268 367 228Q429 188 513 188Z",
      ],
      P: [
        812,
        "M433 552Q481 552 513 567Q544 581 560 611Q576 640 576 679Q576 738 541 772Q506 806 433 806H232V552ZM812 679Q812 621 790 563Q769 506 725 459Q680 413 611 385Q542 357 446 357H232V0H0V1000H446Q569 1000 650 956Q731 912 772 839Q812 765 812 679Z",
      ],
      Q: [
        1026,
        "M417 329H606V-126H417ZM513 -10Q405 -10 313 27Q221 64 150 132Q79 200 40 294Q0 387 0 500Q0 613 40 706Q79 800 150 868Q221 936 313 973Q406 1010 513 1010Q620 1010 713 973Q806 936 876 868Q947 800 986 706Q1026 613 1026 500Q1026 387 986 294Q946 200 876 132Q805 64 712 27Q620 -10 513 -10ZM513 188Q595 188 658 228Q720 268 755 339Q790 409 790 500Q790 592 755 662Q720 732 658 772Q595 812 513 812Q429 812 367 772Q305 732 270 662Q236 592 236 500Q236 409 270 339Q305 268 367 228Q429 188 513 188Z",
      ],
      R: [
        831,
        "M576 679Q576 738 541 772Q506 806 433 806H232V552H433Q481 552 513 567Q544 581 560 611Q576 640 576 679ZM446 1000Q569 1000 650 956Q731 912 772 839Q812 765 812 679Q812 621 790 563Q769 506 725 459Q680 413 611 385Q542 357 446 357H232V0H0V1000ZM566 437 831 0H574L323 437Z",
      ],
      S: [
        764,
        "M216 298Q223 257 246 230Q268 204 303 192Q337 179 380 179Q452 179 490 210Q528 241 528 288Q528 326 504 350Q481 373 440 390Q398 406 344 423Q286 439 229 459Q171 480 122 511Q74 543 45 593Q16 643 17 719Q17 813 64 878Q112 943 193 977Q275 1010 381 1010Q475 1010 549 983Q623 955 672 902Q721 849 742 771L528 729Q522 760 501 781Q479 802 450 812Q420 823 389 823Q352 823 321 811Q290 799 272 776Q253 753 253 722Q253 688 274 667Q296 646 333 630Q370 614 415 599Q474 581 535 559Q596 538 648 504Q700 471 732 419Q764 367 764 288Q764 204 723 137Q682 70 600 30Q519 -10 394 -10Q290 -10 207 20Q124 50 70 109Q17 167 0 251Z",
      ],
      T: [852, "M0 1000H852V806H542V0H310V806H0Z"],
      U: [
        858,
        "M0 1000H232V379Q232 318 256 275Q281 232 325 210Q369 188 427 188Q486 188 531 210Q577 232 602 275Q626 318 626 379V1000H858V398Q858 295 823 219Q788 142 727 91Q665 40 587 15Q508 -10 423 -10Q308 -10 212 35Q116 81 58 171Q0 261 0 398Z",
      ],
      V: [1007, "M758 1000H1007L649 0H358L0 1000H249L504 235Z"],
      W: [1426, "M544 0H262L0 1000H252L405 272L585 1000H844L1020 274L1175 1000H1426L1164 0H883L714 668Z"],
      X: [995, "M0 1000H269L503 671L726 1000H995L643 500L995 0H726L503 329L269 0H0L362 500Z"],
      Y: [988, "M723 1000H988L610 335V0H378V335L0 1000H264L494 572Z"],
      Z: [759, "M759 819 268 194H759V0H0V180L487 806H0V1000H759Z"],
      "?": [
        673,
        "M338 1010Q436 1010 512 975Q587 940 630 872Q673 804 673 706Q673 613 631 549Q590 486 517 453Q445 420 352 419L345 311H139L132 572H212Q263 572 305 578Q347 584 377 598Q407 613 423 640Q439 666 439 707Q437 742 425 765Q412 788 389 800Q366 813 331 813Q276 813 248 784Q220 756 220 703H0Q-2 789 36 859Q74 929 150 969Q226 1010 338 1010ZM245 -11Q182 -11 143 26Q105 64 105 117Q105 172 143 209Q182 247 245 247Q307 247 346 209Q384 172 384 117Q384 64 346 26Q307 -11 245 -11Z",
      ],
    },
    {
      A: [
        574,
        "M0 0 134 1000H443L461 845H265L258 596L230 373H318L277 218H214L181 0ZM393 0 321 597 315 783H466L574 0Z",
      ],
      B: [
        520,
        "M0 0V1000H176V0ZM255 0V155H261Q301 155 322 176Q342 196 343 236Q343 258 343 277Q343 297 343 319Q342 380 323 405Q304 430 261 430H255V586H261Q301 586 322 612Q343 639 343 688Q343 711 343 732Q342 753 343 776Q343 810 322 827Q301 845 260 845H255V1000H260Q395 1000 456 946Q518 892 518 766Q518 743 518 723Q518 703 517 683Q513 617 488 578Q462 539 408 521V493Q464 475 490 435Q516 395 519 327Q521 302 520 281Q520 260 519 234Q513 109 454 55Q395 0 261 0Z",
      ],
      C: [
        535,
        "M228 -11Q110 -4 58 53Q5 109 2 229Q1 301 1 368Q0 435 0 500Q0 566 1 633Q1 701 2 773Q4 887 58 945Q112 1003 228 1011V863Q203 856 191 837Q179 818 178 782Q176 710 175 640Q174 569 174 500Q174 431 175 361Q176 291 178 219Q179 184 191 164Q203 144 228 137ZM307 -11V136Q333 144 344 163Q356 183 357 219Q358 245 359 269Q359 293 359 318Q358 343 357 373H534Q535 339 535 300Q535 261 534 229Q531 109 478 53Q425 -3 307 -11ZM351 628Q352 653 352 679Q353 706 353 732Q353 758 352 782Q351 817 341 836Q330 854 307 862V1011Q418 1002 472 943Q526 885 529 772Q530 750 530 725Q530 700 529 675Q528 651 528 628Z",
      ],
      D: [
        521,
        "M0 0V1000H176V0ZM255 0V155H260Q300 155 321 173Q341 191 342 225Q343 296 344 364Q346 433 346 501Q346 569 344 637Q343 706 342 776Q341 810 321 827Q300 845 260 845H255V1000H260Q395 1000 455 943Q516 886 518 755Q520 664 520 582Q521 501 520 419Q520 337 518 246Q516 115 455 57Q395 0 260 0Z",
      ],
      E: [439, "M0 0V1000H176V0ZM256 0V155H439V0ZM256 430V586H427V430ZM256 845V1000H439V845Z"],
      F: [440, "M0 0V1000H176V0ZM255 430V586H428V430ZM255 845V1000H440V845Z"],
      G: [
        536,
        "M229 -11Q113 -4 60 53Q8 110 4 229Q2 286 1 355Q0 424 0 497Q0 570 1 638Q2 707 4 762Q8 885 61 944Q113 1003 229 1011V864Q204 858 192 840Q181 823 179 793Q176 724 174 650Q172 576 172 501Q172 425 174 351Q176 277 179 208Q181 178 193 160Q205 143 229 136ZM308 -11V136Q334 142 347 160Q360 177 362 208Q364 224 364 246Q364 268 364 289Q364 311 362 327H290V480H534Q537 421 536 354Q536 287 533 229Q527 110 475 53Q422 -3 308 -11ZM354 629Q356 671 356 711Q356 751 354 793Q352 823 341 839Q330 856 308 863V1011Q419 1003 471 947Q522 891 530 772Q532 741 532 701Q532 660 530 629Z",
      ],
      H: [510, "M0 0V1000H176V0ZM116 430V586H294L253 430ZM335 0V1000H510V0Z"],
      I: [176, "M0 0V1000H176V0Z"],
      J: [
        508,
        "M211 -11Q102 -3 53 53Q4 109 1 229Q0 262 0 301Q0 340 1 373H166Q165 349 165 320Q165 290 165 261Q165 232 166 208Q167 177 178 160Q189 143 211 137ZM290 -11V137Q313 144 322 161Q332 178 332 208V1000H508V229Q508 109 458 53Q407 -3 290 -11Z",
      ],
      K: [
        560,
        "M0 0V526H208L273 761L360 1000H552L180 154V0ZM382 0 304 267 411 507 560 0ZM0 589V1000H188L186 764L161 589Z",
      ],
      L: [420, "M0 0V1000H176V0ZM255 0V155H420V0Z"],
      M: [
        890,
        "M330 1 259 295 204 845H0V1000H322L399 617L419 156H472L490 616L569 1000H890V845H685L631 295L555 1ZM0 0V788H153L181 303V0ZM708 0V304L737 788H890V0Z",
      ],
      N: [
        622,
        "M316 0 243 331 188 846H0V1000H293L365 680L435 155H622V0ZM0 0V784H136L161 379L175 0ZM484 217 458 587 445 1000H622V217Z",
      ],
      O: [
        536,
        "M229 -11Q110 -4 58 53Q5 109 2 230Q1 303 1 369Q0 436 0 501Q0 566 1 632Q1 699 2 771Q5 891 58 948Q110 1004 229 1011V863Q205 856 193 836Q181 817 180 782Q177 711 176 640Q174 570 174 501Q174 431 176 361Q177 291 180 219Q181 184 193 164Q205 144 229 137ZM308 -11V137Q333 144 344 164Q356 184 356 219Q360 291 361 361Q363 431 363 501Q363 570 361 640Q359 711 356 782Q356 817 344 837Q333 856 308 863V1011Q423 1003 475 946Q526 890 531 771Q534 699 535 632Q536 565 536 500Q536 435 535 369Q534 302 531 230Q526 110 475 54Q423 -3 308 -11Z",
      ],
      P: [
        518,
        "M0 0V1000H176V0ZM255 327V482H259Q299 482 319 500Q339 518 340 551Q342 584 343 623Q344 662 343 702Q342 742 340 776Q339 810 319 827Q299 845 259 845H255V1000H259Q393 1000 452 946Q512 892 516 767Q518 710 518 663Q518 615 516 560Q512 436 452 381Q392 327 259 327Z",
      ],
      Q: [
        536,
        "M2 230Q1 303 1 369Q0 436 0 501Q0 566 1 632Q1 699 2 771Q5 891 58 948Q110 1004 229 1011V863Q205 856 193 836Q181 817 180 782Q177 711 176 640Q174 570 174 501Q174 431 176 361Q177 291 180 219Q181 184 193 164Q205 144 229 137V-11Q110 -4 58 53Q5 109 2 230ZM189 -24H358Q366 -43 385 -51Q403 -59 432 -55V-197Q319 -206 261 -165Q203 -124 189 -24ZM308 -11V137Q333 144 344 164Q356 184 356 219Q360 291 361 361Q363 431 363 501Q363 570 361 640Q359 711 356 782Q356 817 344 837Q333 856 308 863V1011Q423 1003 475 946Q526 890 531 771Q534 699 535 632Q536 565 536 500Q536 435 535 369Q534 302 531 230Q526 110 475 54Q423 -3 308 -11Z",
      ],
      R: [
        536,
        "M353 0 260 343H255V499H259Q298 499 318 516Q338 534 340 567Q342 601 343 636Q343 672 343 707Q342 742 340 776Q338 810 318 827Q298 845 259 845H254V1000H259Q393 1000 452 946Q512 892 516 767Q518 729 518 700Q518 670 518 642Q518 613 516 576Q511 426 421 376L536 0ZM0 0V1000H176V0Z",
      ],
      S: [
        532,
        "M227 -11Q114 -3 62 53Q10 109 5 229Q5 251 4 276Q4 301 6 326Q7 351 10 373H176Q173 326 172 281Q172 236 176 197Q177 174 190 159Q203 144 227 137ZM306 -11V138Q327 144 339 159Q351 174 354 197Q356 219 357 241Q358 264 357 286Q356 308 354 330Q351 359 332 382Q313 404 281 411L173 436Q109 451 72 482Q35 512 19 559Q2 606 1 668Q0 697 0 722Q0 746 1 772Q5 891 58 947Q111 1003 227 1011V863Q204 856 192 842Q180 827 177 804Q173 770 173 736Q173 702 177 668Q180 639 194 618Q208 596 240 589L337 569Q405 554 447 522Q489 491 509 442Q529 394 532 330Q532 314 532 297Q532 280 532 262Q531 245 530 229Q526 110 473 53Q421 -3 306 -11ZM355 629Q356 673 357 717Q358 761 356 804Q355 828 342 843Q330 857 306 864V1011Q419 1003 470 947Q522 891 527 772Q528 744 527 704Q526 664 524 629Z",
      ],
      T: [515, "M170 0V789H346V0ZM0 845V1000H515V845Z"],
      U: [
        533,
        "M2 229Q0 420 0 615Q0 809 2 1000H179Q176 872 176 738Q175 604 176 469Q177 335 178 208Q178 180 191 163Q203 146 227 137V-11Q108 -3 56 53Q4 109 2 229ZM306 -11V137Q331 146 342 163Q354 180 354 208Q356 335 357 469Q358 604 357 738Q356 872 354 1000H530Q533 809 533 615Q533 420 530 229Q528 109 476 53Q424 -3 306 -11Z",
      ],
      V: [596, "M0 1000H182L253 492L265 210H115ZM124 155H330L344 492L415 1000H596L456 0H146Z"],
      W: [
        999,
        "M588 0 545 285 527 844H472L454 285L443 210H289L291 553L372 994H626L707 553L709 155H916L901 0ZM91 0 0 1000H176L208 553L228 155H430L404 0ZM769 210 790 553 821 1000H999L921 210Z",
      ],
      X: [
        561,
        "M0 0 121 379H251L240 246L172 0ZM5 1000H177L240 766L258 589H394L561 0H389L325 246L306 434H180ZM313 644 325 766 386 1000H558L450 644Z",
      ],
      Y: [
        564,
        "M183 0V317H163L0 1000H180L232 752L254 460H413L378 317H359V0ZM314 515 331 752 383 1000H564L435 515Z",
      ],
      Z: [484, "M0 0V155H464V0ZM15 845V1000H484V845ZM27 210 272 790H456L204 210Z"],
      "?": [
        558,
        "M198 282 195 329Q191 380 197 418Q203 457 228 490Q252 523 305 557L328 571Q343 581 350 598Q357 615 359 634Q361 654 361 671V794Q361 817 350 831Q339 846 315 852V1013Q445 1006 502 946Q558 886 558 759Q558 749 558 734Q558 720 558 704Q558 688 558 671Q558 600 544 557Q531 515 510 491Q490 468 468 457Q446 445 429 437L396 421Q368 406 363 381Q357 356 353 329L348 282ZM2 645Q1 673 1 690Q0 707 0 721Q0 736 1 759Q9 886 63 945Q117 1005 236 1013V851Q217 843 206 829Q196 815 194 795Q192 757 192 717Q192 677 193 645ZM160 0V167H389V0Z",
      ],
    },
  ];

  function initials(text, face, w, h, color, baseline = 128) {
    const upper = Array.from(text.normalize("NFC").toUpperCase()).slice(0, 2);
    if (!upper.length) upper.push("?");
    const glyphs = upper.map((c) => lettering[face][c]);
    if (glyphs.some((g) => !g)) {
      const label = upper.join("").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
      return `<text x="128" y="${baseline}" text-anchor="middle" dominant-baseline="central" fill="${color}" font-family="system-ui,sans-serif" font-weight="800" font-size="${Math.round(Math.min(h * 1.12, w / upper.length))}">${label}</text>`;
    }
    const gap = face === 0 ? 75 : 115;
    const width = glyphs.reduce((sum, [x]) => sum + x, 0) + gap * (glyphs.length - 1);
    const scale = Math.min(w / width, h / 1000);
    let pen = 0;
    const word = glyphs
      .map(([x, d]) => {
        const shape = group(`translate(${pen} 0)`, path(d, color));
        pen += x + gap;
        return shape;
      })
      .join("");
    return group(
      `translate(${round(128 - (width * scale) / 2)} ${round(baseline + 500 * scale)}) scale(${scale.toFixed(5)} -${scale.toFixed(5)})`,
      word
    );
  }

  function monogram(r, p, text) {
    const [ink, shade, steel, sky, white, fire, gold, red] = p;
    const sides = pick(r, [6, 8, 10]),
      phase = sides === 8 ? Math.PI / 8 : 0;
    const pt = (i, rad) =>
      [
        round(128 + rad * Math.sin(phase + (i * 2 * Math.PI) / sides)),
        round(128 - rad * Math.cos(phase + (i * 2 * Math.PI) / sides)),
      ].join(" ");
    const bevel = [white, sky, steel, shade, red, fire, gold, white, sky, steel];
    const frame = (rad) => "M" + seq(sides, (i) => pt(i, rad) + " ") + "Z";
    const turn = pick(r, [-1, 1]) * roll(r, 22, 47);
    return (
      grad("bg", [shade, ink]) +
      rect(paintRef("bg")) +
      rotate(
        turn,
        rect(steel, -80, -80, 420, 145) +
          rect(sky, -80, 32, 420, 25) +
          rect(red, -80, 192, 420, 144) +
          rect(fire, -80, 199, 420, 32) +
          rect(gold, -80, 231, 420, 38) +
          seq(6, (i) => rect(white, -80, 73 + 21 * i, 420, 0.8, 0.22))
      ) +
      grad("face", [shade, ink, ink]) +
      path(frame(118), ink) +
      seq(sides, (i) => path(`M${pt(i, 112)} ${pt(i + 1, 112)} ${pt(i + 1, 99)} ${pt(i, 99)}Z`, bevel[i])) +
      path(frame(99), paintRef("face")) +
      line(frame(97), white, 1, 0.45) +
      initials(text, 0, 148, 74, white) +
      path("M114 69H142L128 59Z", sky) +
      path("M114 187H142L128 197Z", fire)
    );
  }

  function letterpress(r, p, text) {
    const [ink, shade, steel, sky, white, fire, gold] = p;
    const angle = round(r() * 26 - 13);
    const rise = roll(r, -9, 11);
    return (
      rect(white) +
      rotate(
        angle,
        path("M-60 -50H320V-4Q194 77 38 45Q-40 32 -60 111Z", sky) +
          path("M-60 -60H340V-40Q146 82 -60 3Z", steel) +
          path(`M-60 254Q2 ${180 + rise} 136 ${208 + rise}Q284 239 330 142V345H-60Z`, gold) +
          path("M-60 302Q26 183 116 229Q229 266 330 151V340H-60Z", fire) +
          path("M70 340Q254 178 350 213V330Z", shade)
      ) +
      initials(text, 1, 158, 112, ink, 128)
    );
  }

  function marble(r, p) {
    const [ink, shade, steel, sky, white, fire, gold, red] = p;
    const colors = [
      ink,
      shade,
      steel,
      sky,
      white,
      gold,
      fire,
      red,
      ink,
      shade,
      steel,
      sky,
      white,
      steel,
      shade,
      ink,
    ];
    const a = roll(r, 4, 85),
      b = roll(r, 15, 90),
      bend = roll(r, -43, 45);
    const seam = (y) => {
      const lift = Math.sin((y + 100) * 0.017) * 32;
      return `M-110 ${y + a}C6 ${y + lift - b} 35 ${y - 100} 125 ${y + bend}S238 ${y + lift + b} 360 ${y - 74}`;
    };
    let layers = rect(ink),
      y = -132;
    for (const [i, c] of colors.entries()) {
      const id = "vein" + i,
        next = colors[(i + 1) % colors.length];
      const gap = i === 4 || i === 5 ? 8 : roll(r, 20, 50);
      layers +=
        grad(id, [c, c, next], 'x1=".1" x2=".9" y1="0" y2=".3"') +
        path(seam(y) + "V480H-110Z", paintRef(id)) +
        line(seam(y + 2), i % 4 === 0 ? gold : white, 0.95, 0.62) +
        line(seam(y + gap * 0.4), white, 0.8, 0.4) +
        line(seam(y + gap * 0.6), ink, 1.1, 0.26);
      y += gap;
    }
    return rect(ink) + rotate(pick(r, [-67, -53, -26, 28, 55, 75]), layers);
  }

  // Repeat the same circle, quadrant and arch at different scales.
  function bauhaus(r, p) {
    const [ink, shade, steel, sky, white, fire, gold, red] = p;
    const bars = roll(r, 5, 9);
    const stripes = (x, y, w, h) => seq(bars, (i) => rect(ink, x + (i * w) / bars, y, w / (2 * bars), h));
    const inset = roll(r, 11, 24);
    const layouts = [
      rect(steel, 0, 0, 128, 128) +
        path("M0 128A128 128 0 0 1 128 0V128Z", sky) +
        dot(140, 87, 62, fire) +
        path("M0 256A128 128 0 0 1 128 128V256Z", ink) +
        path("M128 128A128 128 0 0 1 256 256H128Z", gold) +
        stripes(166, 168, 90, 88) +
        dot(96, 167, 33, white) +
        dot(96, 167, inset, red),
      rect(ink, 0, 0, 256, 93) +
        dot(99, 84, 68, gold) +
        path("M31 84A68 68 0 0 0 167 84Z", fire) +
        rect(sky, 0, 149, 82, 107) +
        rect(steel, 82, 149, 174, 107) +
        path("M93 256V153A73 73 0 0 1 239 153V256H205V153A39 39 0 0 0 127 153V256Z", ink) +
        stripes(0, 111, 66, 145) +
        dot(166, 153, inset + 4, white),
      path("M0 0H153V256H0Z", steel) +
        path("M0 0H153V153C68 153 0 85 0 0", sky) +
        rect(gold, 153, 0, 103, 109) +
        dot(148, 107, 76, ink) +
        dot(148, 107, inset + 25, fire) +
        path("M0 116A140 140 0 0 1 140 256H0Z", white) +
        stripes(158, 201, 98, 55) +
        dot(57, 199, 33, red),
      rect(ink, 0, 0, 256, 256) +
        dot(128, 128, 128, fire) +
        path("M0 128A128 128 0 0 0 256 128Z", gold) +
        path("M128 0A128 128 0 0 0 0 128H128Z", sky) +
        rect(white, 0, 128, 128, 128) +
        stripes(0, 128, 100, 128) +
        dot(128, 128, 58, ink) +
        dot(128, 128, inset + 10, white),
      rect(gold, 0, 0, 256, 128) +
        rect(steel, 0, 128, 256, 128) +
        path("M24 256V101A77 77 0 0 1 178 101V256Z", red) +
        path("M52 256V101A49 49 0 0 1 150 101V256Z", fire) +
        path("M80 256V101A21 21 0 0 1 122 101V256Z", white) +
        stripes(191, 0, 65, 128) +
        dot(177, 177, 62, ink) +
        dot(177, 177, inset + 12, sky),
      rect(sky, 0, 0, 256, 256) +
        rect(ink, 0, 0, 128, 128) +
        path("M128 128A128 128 0 0 1 256 0V128Z", fire) +
        path("M0 128A128 128 0 0 0 128 256V128Z", red) +
        path("M128 256A128 128 0 0 0 256 128H128Z", white) +
        stripes(132, 131, 112, 45) +
        dot(64, 64, 51, gold) +
        dot(64, 64, inset, ink),
    ];
    const print = rotate(90 * roll(r, 0, 3), pick(r, layouts));
    return rect(white) + (r() < 0.5 ? print : group("translate(256 0) scale(-1 1)", print));
  }

  function atmosphere(r, p, high = 91) {
    const [ink, shade, steel, sky, white, , gold] = p;
    return (
      stars(r, 42, high) +
      seq(8, () => {
        const x = roll(r, -65, 218),
          y = roll(r, 44, high + 9),
          w = roll(r, 22, 92);
        return path(`M${x} ${y}l${w * 0.67} -2.6 ${w * 0.33} 3 -${w} 1Z`, pick(r, [gold, white, sky]), 0.27);
      })
    );
  }

  function ridge(r, y, c, amp, n = 18) {
    const edge = seq(
      n + 1,
      (i) => `${round((i * 256) / n)} ${round(y - amp * (r() * 0.64 + 0.36 * Math.abs((i * 2) / n - 1)))} `
    );
    return path("M" + edge + "V256H0Z", c);
  }
  function fir(x, y, h, c) {
    return group(
      `translate(${x} ${y}) scale(${round(h / 10)})`,
      path("M0 -10L-1.7 -5.8H-1L-2.45 -2.9H-1.5L-3 0H3L1.5 -2.9H2.45L1 -5.8H1.7Z", c)
    );
  }
  // Use the five Afterglow silhouettes at the same scale in both scenes.
  const birds = (x, y, c) =>
    group(
      `translate(${x} ${y}) scale(.28) translate(-1150 -178)`,
      `<g fill="${c}">
        <path transform="translate(1165 192) scale(1.08)" d="M-21 0l2-1q2-2 4 0l10 .5Q-9-5-8-9l-4-9 4 3-1-3 4 4-1-3Q0-13 0-8l2 5Q6-5 9-10l9-5-3 4 5-2-6 5Q12-3 7 0l9 1-8 2Q0 7-5 1l-11-.4Z"/>
        <path transform="translate(1195 153) scale(0.76)" d="M-22 0l4-1.6q2-2 5 0L-5-1Q-8-5-14-7l6 1-2-2Q-3-7 1-3Q6-4 8-9l7-6-2 4 5-3-3 4 4-2-6 8-6 5 8 1-8 1Q1 7-5 1l-10-.4Z"/>
        <path transform="translate(1128 142) scale(0.66)" d="M-23 0l4-1.5q2-2 5 0l8 .5Q-13-9-20-9l5-1Q-7-9 1-3Q9-4 13-7l9-1-4 2 8-1-9 4-9 4 8 1-8 1Q1 7-6 1l-11-.5Z"/>
        <path transform="translate(1209 204) scale(0.7)" d="M-19 0l3-1.5q2-2 5 0l7 .5Q-9-4-13-12l4 2-1-3 6 4 5 6Q6-7 7-12l5-6 0 4 4-3-3 8-6 9 9 2-8 1Q0 7-5 1l-10-.5Z"/>
        <path transform="translate(1092 185) scale(0.76)" d="M-21-1l3-1.5q2-2 5 0L-4-2Q2-6 8-3l9 1 7 4-8-1 5 3-12-2L5 2Q0 4-3 10l-8 4 3-4-5 2 5-8 4-3-10-1Z"/>
      </g>`
    );

  function sunset(r, p) {
    const [ink, shade, steel, sky, white, fire, gold, red] = p;
    const x = roll(r, 92, 161),
      y = roll(r, 89, 106),
      rad = roll(r, 51, 68),
      water = 158;
    const skyArt =
      grad("sky", [ink, steel, fire, gold]) +
      rect(paintRef("sky"), 0, 0, 256, 177) +
      glow(
        "halo",
        [
          [gold, 0, 0.95],
          [fire, 0.55, 0.42],
          [fire, 1, 0],
        ],
        x / 256,
        y / 256,
        0.53
      ) +
      rect(paintRef("halo")) +
      atmosphere(r, p, 99) +
      disc(x, y, rad, 8, white, 0.62) +
      disc(x, y, rad, 24, sky, 0.57) +
      grad("sun", [white, gold, fire, red]) +
      `<defs><clipPath id="slices">${rect("#fff", 0, 0, 256, y - 3)}${seq(8, (i) => rect("#fff", 0, y + i * 8, 256, 7.1 - i * 0.8))}</clipPath></defs>` +
      `<g clip-path="url(#slices)">${dot(x, y, rad, paintRef("sun"))}</g>` +
      birds(x + 32, y - 27, shade);
    const mountains = seq(3, (i) => {
      const col = [steel, shade, ink][i],
        gap = 10 + i * 19;
      let out = "";
      for (const sign of [-1, 1]) {
        const side = sign < 0 ? 0 : 256,
          edge = sign < 0 ? x - gap : x + gap;
        const points = seq(
          14,
          (j) =>
            `${round(side + ((edge - side) * j) / 14)} ${round(160 - (1 - j / 14) * (70 - i * 12) * (r() * 0.46 + 0.64))} `
        );
        out += path(`M${points}${edge} 161H${side}Z`, col);
      }
      return out;
    });
    const lake =
      grad("water", [sky, steel, shade, ink]) +
      rect(paintRef("water"), 0, water, 256, 98) +
      glow(
        "reflection",
        [
          [gold, 0, 1],
          [fire, 0.44, 0.85],
          [red, 0.75, 0.26],
          [red, 1, 0],
        ],
        0.5,
        0,
        0.48
      ) +
      rect(paintRef("reflection"), x - 117, water, 234, 180) +
      seq(103, (i) => {
        const depth = r(),
          yy = water + round(98 * depth),
          w = round(2 + r() * (10 + depth * 31));
        const spread = 16 + depth * 50,
          xx = round(i % 4 === 0 ? r() * 256 : x + (r() - 0.5) * spread);
        const bright = Math.abs(xx - x) < spread * 0.42;
        return rect(
          bright ? pick(r, [gold, white, fire]) : sky,
          round(xx - w / 2),
          yy,
          w,
          round(0.5 + depth * r() * 1.85),
          bright ? 0.92 : 0.54
        );
      });
    const shore = seq(2, (i) => {
      const w = i ? x * 0.72 : (256 - x) * 0.68;
      const trees = seq(32, (k) =>
        fir(round((k * w) / 32), round(water + 5 - k * 0.15), round(4 + r() * 34 * (1 - k / 33)), ink)
      );
      const bank = path(
        `M0 154L${round(w * 0.45)} 156L${round(w)} 158l-6 5-19 2-16 6-14 3 8 2 4 4 9 2-13 3-25 3-9 4L0 202Z`,
        ink
      );
      return i ? bank + trees : group("translate(256 0) scale(-1 1)", bank + trees);
    });
    return skyArt + mountains + lake + shore;
  }

  function terrain(r, p) {
    const [ink, shade, steel, sky, white, fire, gold] = p;
    const x = roll(r, 94, 164),
      y = roll(r, 50, 86),
      sun = x > 128 ? 69 : 187;
    const skyArt =
      grad("sky", [shade, sky, white]) +
      rect(paintRef("sky"), 0, 0, 256, 173) +
      atmosphere(r, p, 74) +
      grad("sun", [gold, fire]) +
      dot(sun, 81, 36, paintRef("sun")) +
      disc(sun, 81, 36, 5, white, 0.8);
    function peak(cx, cy, s, lit) {
      const rock = path(
        "M-134 135L-79 84L-57 56L-41 48L-28 23L-21 22L0 0L13 14L34 30L48 56L66 66L93 103L140 135V235H-134Z",
        steel
      );
      const dark =
        path("M0 0L13 14L34 30L48 56L66 66L93 103L140 135L72 168L5 57L12 49L3 21Z", shade) +
        path("M41 65L128 150L80 130ZM-41 48L-59 76L-22 36L-36 66L-81 102Z", shade, 0.68);
      const snow =
        path(
          "M-79 84L-57 56L-41 48L-28 23L-21 22L0 0L13 14L34 30L49 57L34 43L27 45L13 29L23 56L0 31L-13 55L-11 37L-29 51L-23 37L-50 64L-46 57Z",
          white
        ) +
        path("M0 0L13 14L34 30L49 57L34 43L27 45L13 29L23 56L0 31L6 29Z", sky) +
        path("M-41 48L-28 23L-21 22L0 0L-24 32Z", lit ? gold : sky) +
        path("M-36 89L0 31L-10 61L-13 58Z", sky);
      return group(`translate(${cx} ${cy}) scale(${s})`, rock + dark + snow);
    }
    return (
      skyArt +
      ridge(r, 168, sky, 75) +
      peak(28, 105, 0.85, false) +
      peak(231, 98, 0.86, false) +
      peak(x, y, 1.22, true) +
      ridge(r, 213, steel, 49) +
      path("M0 173Q76 207 134 174T256 151V256H0", shade) +
      path("M0 201L81 193L138 186L211 202L256 172V256H0Z", sky, 0.42) +
      path("M0 183Q74 222 163 211T256 194V256H0Z", ink) +
      seq(34, (i) => fir(i * 8, round(200 + 18 * Math.sin(i * 0.082)), roll(r, 8, 27), ink)) +
      seq(7, (i) => fir(i * 6, 241, roll(r, 33, 69), ink)) +
      birds(sun, 68, shade)
    );
  }

  function rings(r, p) {
    const [ink, shade, steel, sky, white, fire, gold, red] = p;
    const slant = pick(r, [-37, -24, -15, 16, 22, 33]);
    const ellipse = (rx, ry, stroke, w, alpha = 1) =>
      `<ellipse cx="128" cy="128" rx="${rx}" ry="${ry}" fill="none" stroke="${stroke}" stroke-width="${w}" opacity="${alpha}"/>`;
    const belt =
      ellipse(139, 49, shade, 17) +
      ellipse(138, 48, sky, 2.2) +
      ellipse(112, 38, gold, 7) +
      ellipse(120, 41, fire, 4) +
      ellipse(131, 45, white, 1.3) +
      ellipse(150, 55, sky, 1);
    const world =
      glow("planet", [white, gold, fire, red, ink], 0.29, 0.15, 0.9) +
      dot(128, 128, 73, paintRef("planet")) +
      `<defs><clipPath id="sphere">${dot(128, 128, 73, "#fff")}</clipPath><clipPath id="front">${rect("#fff", 0, 128)}</clipPath></defs>` +
      `<g clip-path="url(#sphere)">${seq(15, (i) => line(`M36 ${51 + i * 11}q90 45 184 -12`, i < 7 ? white : ink, roll(r, 1, 8), 0.13))}${line("M30 110Q128 214 232 120", ink, 17, 0.36)}</g>` +
      `<g clip-path="url(#front)">${belt}</g>`;
    const moon = glow("moon", [white, sky, steel, shade], 0.27, 0.19, 0.88);
    const mx = roll(r, 64, 144);
    return (
      glow("night", [steel, shade, ink], 0.55, 0.51, 0.62) +
      rect(paintRef("night")) +
      stars(r, 105, 255) +
      rotate(
        slant,
        belt + world + moon + dot(mx, 34, 13, paintRef("moon")) + dot(186, 219, 8, paintRef("moon"))
      ) +
      glint(37, 45, 7, white) +
      glint(225, 195, 5, gold)
    );
  }

  function bloom(r, p) {
    const [ink, shade, steel, sky, white, fire, gold, red] = p;
    const count = pick(r, [6, 7, 8, 9, 10]),
      angle = round(r() * 56 - 28);
    const leaves = roll(r, 10, 15);
    const leaf = "M0 0Q-59 -43 -9 -114Q0 -124 0 -135C54 -83 34 -27 0 0Z";
    const blade = "M0 -135Q-20 -39 0 0C52 -47 50 -85 0 -135";
    function petals(n, scale, shift, id, c) {
      return seq(n, (i) =>
        group(
          `rotate(${round((360 * i) / n + shift)}) scale(${scale})`,
          path(leaf, paintRef(id)) + path(blade, c, 0.22) + line("M0 0Q-15 -62 0 -126", white, 1.4, 0.55)
        )
      );
    }
    const pollen = seq(15, (i) => group(`rotate(${24 * i})`, dot(0, -15, 2, gold)));
    return (
      glow("sky", [steel, ink], 0.55, 0.42, 0.74) +
      rect(paintRef("sky")) +
      grad("leaf", [sky, steel, shade]) +
      grad("outer", [gold, fire, red, ink]) +
      grad("inner", [white, gold, fire, red]) +
      group(
        `translate(128 128) rotate(${angle})`,
        petals(leaves, 1.3, 5, "leaf", ink) +
          petals(count, 0.92, 0, "outer", red) +
          petals(count, 0.68, 180 / count, "inner", fire) +
          petals(count, 0.43, 0, "outer", red) +
          dot(0, 0, 20, ink) +
          pollen +
          dot(0, 0, 8, gold)
      )
    );
  }

  // DiceBear supplies the faces. Each collection gets its own background, scale and ink.
  function character(kind, r, p, seed) {
    const [ink, shade, steel, sky, white, fire, gold, red] = p;
    const library = window.identityArt;
    if (!library?.coll[kind]) return null;
    const avatar = library.core
      .createAvatar(library.coll[kind], { seed, size: 512, backgroundColor: [] })
      .toString();
    const span = Number(avatar.match(/viewBox="0 0 (\d+)/)[1]);
    const inside = avatar.slice(avatar.indexOf(">") + 1, avatar.lastIndexOf("</svg>"));
    const art = inside
      .replace(/(fill|stroke)="#(?:000000|000)"/gi, `$1="${ink}"`)
      .replace(/(fill|stroke)="#(?:ffffff|fff)"/gi, `$1="${white}"`);
    const figure = (size, x, y) => group(`translate(${x} ${y}) scale(${(size / span).toFixed(7)})`, art);
    if (kind === "lorelei") {
      const moonX = roll(r, 102, 155);
      return (
        grad("sky", [shade, steel, sky]) +
        rect(paintRef("sky")) +
        stars(r, 34, 115) +
        grad("sun", [white, gold, fire]) +
        dot(moonX, 124, 95, paintRef("sun")) +
        disc(moonX, 124, 95, 6, white, 1) +
        disc(moonX, 124, 95, 10, sky, 0.75) +
        ridge(r, 237, steel, 57) +
        ridge(r, 258, shade, 48) +
        glint(35, 72, 10, white) +
        glint(218, 57, 5, gold) +
        figure(247, 4, 6)
      );
    }
    if (kind === "notionists") {
      const left = r() > 0.5;
      const poster =
        rect(white) +
        rect(sky, 0, 0, 67, 256) +
        path("M0 256V165A90 90 0 0 1 90 75H165V256Z", steel) +
        dot(182, 86, 68, fire) +
        path("M256 97A91 91 0 0 0 165 188V256H256Z", gold) +
        seq(8, (j) => line(`M${163 + 12 * j} 256v-53a72 72 0 0 1 72-72`, red, 2, 0.65));
      return (left ? group("translate(256 0) scale(-1 1)", poster) : poster) + figure(256, 0, 0);
    }
    const glowX = roll(r, 83, 160);
    return (
      grad("paper", [sky, white]) +
      rect(paintRef("paper")) +
      grad("warm", [gold, fire]) +
      dot(glowX, 132, 114, paintRef("warm")) +
      seq(7, (i) => rect(white, 0, roll(r, 95, 131) + i * 10, 256, 2 + i, 0.34)) +
      path("M0 128Q48 131 107 192T256 143V256H0", steel) +
      path("M0 210Q123 245 256 165V256H0", shade) +
      figure(257, -1, 2)
    );
  }

  // One pixel is a cell on the 48 × 48 board. Sky, light, ridges and water share
  // a horizon so the reflections stay directly below the light source.
  function vista(grid, s, mix, kind, night = false) {
    const { colors: p, x: sx, y: sy, r } = s;
    const [ink, shade, steel, sky, white, fire, gold, red] = p;
    const W = 48,
      H = 48;
    const put = (x, y, c) => {
      if (y >= 0 && y < H && x >= 0 && x < W) grid[y][x] = c;
    };
    const band = (x, y, w, c) => {
      for (let k = 0; k < w; k++) put(x + k, y, c);
    };
    const top = night ? ink : mix(steel, sky, 0.35),
      mid = night ? steel : mix(white, gold, 0.4);
    const low = night ? mix(shade, sky, 0.26) : mix(fire, white, 0.35);
    for (let y = 0; y < 48; y++) {
      const t = (Math.floor(y / 3) * 3) / 24;
      const c = t < 0.58 ? mix(top, mid, t / 0.58) : mix(mid, low, Math.min(1, (t - 0.58) * 2.4));
      band(0, y, W, c);
    }
    for (let i = 0; i < 17; i++) put(roll(r, 0, 47), roll(r, 0, 15), mix(top, white, night ? 0.93 : 0.55));
    for (let i = 0; i < 6; i++) {
      const y = roll(r, 4, 18),
        x = roll(r, -5, 45);
      band(x, y, roll(r, 5, 14), mix(grid[y][Math.max(0, x)], white, 0.32));
    }
    const rad = kind === "pixel" ? 8 : kind === "duck" ? 6 : 5;
    for (let j = -rad; j <= rad; j++) {
      const extent = Math.floor(Math.sqrt(rad * rad - j * j));
      const c = night ? white : j < 0 ? gold : mix(gold, fire, j / rad);
      if (!night && j > 1 && j % 3 === 0) continue;
      band(sx - extent, j + sy, extent * 2 + 1, c);
    }
    const edge = (base, heights, c, lit) => {
      for (let x = 0; x < W; x++) {
        const k = Math.floor(x / 8),
          fract = (x % 8) / 8;
        const y = base + Math.round(heights[k] * (1 - fract) + heights[k + 1] * fract + r() * 1.2);
        for (let j = y; j < 42; j++) put(x, j, j - y <= 2 && lit && heights[k + 1] < heights[k] ? lit : c);
      }
    };
    const horizon = kind === "duck" ? 30 : kind === "pixel" ? 38 : 39;
    edge(16, [3, -3, 4, -1, 5, -2, 3], night ? steel : mix(steel, sky, 0.43), night ? sky : white);
    edge(22, [-4, 4, 1, 6, 0, 3, -5], night ? shade : steel, night ? null : mix(steel, sky, 0.55));
    edge(28, [-3, 0, 6, 8, 6, 1, -4], night ? ink : shade);
    for (let t = 0; t < 16; t++) {
      const x = roll(r, 0, 11),
        xx = t % 2 ? x : 47 - x,
        h = roll(r, 2, 8);
      const foot = Math.min(horizon - 1, 27 + Math.floor(x / 2));
      for (let k = 0; k < h; k++) {
        const b = Math.floor(k / 3);
        band(xx - b, foot - h + k, 2 * b + 1, night ? ink : mix(ink, shade, 0.56));
      }
    }
    const water = (y) => {
      band(0, y, W, mix(steel, ink, Math.min(1, (y - horizon) / 19)));
      if ((y - horizon) % 2 === 0)
        band(sx - roll(r, 1, 6), y, roll(r, 3, 9), pick(r, [sky, white, night ? sky : gold]));
      for (let n = 0; n < 4; n++) band(roll(r, 0, 47), y, roll(r, 1, 4), mix(sky, steel, r()));
    };
    for (let y = horizon; y < H; y++) water(y);
    return water;
  }

  function pixels(grid, backdrop, rim = false) {
    const edge = (x, y) => backdrop[y]?.[x] && grid[y][x] === backdrop[y][x];
    const halo = (x, y) =>
      x > 0 &&
      y > 0 &&
      x < 47 &&
      y < 47 &&
      edge(x, y) &&
      (!edge(x - 1, y) || !edge(x + 1, y) || !edge(x, y - 1) || !edge(x, y + 1));
    const cell = (x, y) => (rim && halo(x, y) ? "#ffecc5" : grid[y][x]);
    let svg = "";
    for (let y = 0; y < 48; y++) {
      let x = 0;
      while (x < 48) {
        const c = cell(x, y);
        let next = x + 1;
        while (next < 48 && cell(next, y) === c) next++;
        svg += `<rect x="${x}" y="${y}" width="${next - x}" height="1" fill="${c}"/>`;
        x = next;
      }
    }
    return `<g shape-rendering="crispEdges">${svg}</g>`;
  }

  // ---------- pixel people (offline, 48x48) ----------
  function pixelAvatar(r, scene, kitRate) {
    const W = 48,
      H = 48;
    const pick = (a) => a[Math.floor(r() * a.length)];
    const chance = (p) => r() < p;
    const ri = (a, b) => a + Math.floor(r() * (b - a + 1));
    const hex2 = (h) => [
      parseInt(h.slice(1, 3), 16),
      parseInt(h.slice(3, 5), 16),
      parseInt(h.slice(5, 7), 16),
    ];
    const toHex = (v) =>
      "#" +
      v
        .map((n) =>
          Math.max(0, Math.min(255, Math.round(n)))
            .toString(16)
            .padStart(2, "0")
        )
        .join("");
    const mix = (a, b, t) => {
      const A = hex2(a),
        B = hex2(b);
      return toHex(A.map((v, i) => v + (B[i] - v) * t));
    };
    const INK = "#2b1f33";
    // tone set: outline, dark, base, light
    const tones = (c, k = 1) => ({
      o: mix(c, INK, 0.62),
      d: mix(c, INK, 0.28 * k),
      b: c,
      l: mix(c, "#ffffff", 0.28 * k),
    });

    const grid = Array.from({ length: H }, () => Array(W).fill(null));
    const inb = (x, y) => x >= 0 && x < W && y >= 0 && y < H;
    const get = (x, y) => (inb(x, y) ? grid[y][x] : null);
    const put = (x, y, c) => {
      if (inb(x, y) && c) grid[y][x] = c;
    };

    // ----- masks -----
    const mask = () => Array.from({ length: H }, () => Array(W).fill(false));
    const has = (m, x, y) => inb(x, y) && m[y][x];
    const ell = (m, cx, cy, rx, ry, v = true) => {
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const dx = (x + 0.5 - cx) / rx,
            dy = (y + 0.5 - cy) / ry;
          if (dx * dx + dy * dy <= 1) m[y][x] = v;
        }
    };
    const rect = (m, x0, y0, x1, y1, v = true) => {
      for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y++)
        for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) m[y][x] = v;
    };
    const tri = (m, x0, y0, x1, y1, x2, y2, v = true) => {
      const A = (ax, ay, bx, by, cx, cy) => (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const px = x + 0.5,
            py = y + 0.5;
          const a = A(x0, y0, x1, y1, px, py),
            b = A(x1, y1, x2, y2, px, py),
            c = A(x2, y2, x0, y0, px, py);
          if ((a >= 0 && b >= 0 && c >= 0) || (a <= 0 && b <= 0 && c <= 0)) m[y][x] = v;
        }
    };
    const sub = (m, s) => {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (s[y][x]) m[y][x] = false;
    };
    const add = (m, s) => {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (s[y][x]) m[y][x] = true;
    };
    const copy = (m) => m.map((rw) => rw.slice());
    const shift = (m, dx, dy) => {
      const o = mask();
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) if (m[y][x] && inb(x + dx, y + dy)) o[y + dy][x + dx] = true;
      return o;
    };
    const edge8 = (m, x, y) =>
      has(m, x, y) &&
      [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].some(([dx, dy]) => !has(m, x + dx, y + dy));

    // ----- renderer: base, curved light crescent (top-left), curved shadow crescent (bottom-right), outline -----
    function render(m, t, o = {}) {
      const { light = 2, shadow = 3, outline = true, lightOnly = null } = o;
      const L = light
        ? (() => {
            const c = copy(m);
            sub(c, shift(m, light, light));
            return c;
          })()
        : null;
      const D = shadow
        ? (() => {
            const c = copy(m);
            sub(c, shift(m, -shadow, -shadow));
            return c;
          })()
        : null;
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          if (!m[y][x]) continue;
          let c = t.b;
          if (D && D[y][x]) c = t.d;
          if (L && L[y][x] && !(D && D[y][x])) c = t.l;
          if (outline && edge8(m, x, y)) c = t.o;
          grid[y][x] = c;
        }
    }
    const paint = (m, c) => {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[y][x]) grid[y][x] = c;
    };
    const line = (y, x0, x1, c) => {
      for (let x = x0; x <= x1; x++) put(x, y, c);
    };

    // ----- palette & theme -----
    const theme = chance(kitRate)
      ? pick([
          "knight",
          "wizard",
          "robot",
          "astronaut",
          "elf",
          "vampire",
          "royal",
          "detective",
          "punk",
          "pirate",
          "ninja",
          "chef",
          "alien",
          "cat",
        ])
      : "civilian";
    let skinBase = pick([
      "#ffe1c9",
      "#f9d1b3",
      "#f0bf98",
      "#e0a67e",
      "#c98c66",
      "#a96f4c",
      "#875538",
      "#5f3b28",
    ]);
    if (theme === "robot") skinBase = pick(["#c7ccd6", "#b3bcc9", "#d9c9a6", "#9fb3c8"]);
    if (theme === "alien") skinBase = pick(["#8fd27a", "#6fc7b0", "#b28fe0", "#7fb6e6"]);
    if (theme === "vampire") skinBase = pick(["#eee6ea", "#e6dde6", "#f2ece9"]);
    if (theme === "elf") skinBase = pick(["#ffe1c9", "#f0bf98", "#c98c66", "#d8e6c8"]);
    const skin = tones(skinBase, 0.8);
    const naturalHair = [
        "#211c26",
        "#3a2a25",
        "#5a3a29",
        "#8a5535",
        "#b8793f",
        "#d4a45c",
        "#eed7a1",
        "#f5efe0",
        "#8f8f95",
        "#dedee2",
        "#c33f34",
        "#e6843c",
      ],
      dyedHair = ["#8b57d1", "#3f88d4", "#43a877", "#e25aa0", "#2f5fb8"];
    const hdist = (a, b) => {
      const A = hex2(a),
        B = hex2(b);
      return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]);
    };
    let hairBase = "#5a3a29";
    for (let k = 0; k < 8; k++) {
      hairBase = chance(0.8) ? pick(naturalHair) : pick(dyedHair);
      if (hdist(hairBase, skinBase) > 70) break;
    }
    if (theme === "wizard") hairBase = pick(["#f5efe0", "#dedee2", "#c9c9d0"]);
    if (theme === "vampire") hairBase = "#1b161f";
    if (theme === "punk") hairBase = pick(["#e6399b", "#3bd47a", "#f2c94c", "#3f88d4", "#ff5c3a", "#8b57d1"]);
    const hair = tones(hairBase);
    const dist = (a, b) => {
      const A = hex2(a),
        B = hex2(b);
      return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]);
    };
    let clothBase = "#3f70d8";
    for (let k = 0; k < 8; k++) {
      clothBase = pick([
        "#3f70d8",
        "#d84a4a",
        "#3cae6d",
        "#e3a53c",
        "#8c5fd8",
        "#2f95ad",
        "#dc5a7e",
        "#5f5f6c",
        "#ece7db",
        "#2d2d35",
        "#c76a3d",
        "#86a86f",
        "#f0d24e",
        "#6bb5d9",
      ]);
      if (dist(clothBase, hairBase) > 90) break;
    }
    const cloth = tones(clothBase, 0.9);
    const bg0 = scene.colors[1];
    vista(grid, scene, mix, "pixel", scene.night);
    const backdrop = grid.map((row) => row.slice());

    // ----- geometry -----
    const cx = 24,
      headCy = 19,
      headRx = 11,
      headRy = 12;
    const headM = mask();
    ell(headM, cx, headCy - 1, headRx, headRx);
    ell(headM, cx, headCy + 3, headRx - 1.6, headRy - 1); // egg
    const bodyM = mask();
    ell(bodyM, cx, 47, 16.5, 13.5);
    const neckM = mask();
    rect(neckM, 21, 28, 27, 36);

    // ----- headwear decision (before hair, so hair can be clipped under it) -----
    const civHat = theme === "civilian" && chance(0.18) ? ri(0, 1) : -1; // 0 beanie, 1 cap
    const brimY =
      theme === "wizard"
        ? 15
        : theme === "detective"
          ? 15
          : theme === "royal"
            ? 9
            : theme === "pirate"
              ? 14
              : theme === "chef"
                ? 13
                : civHat === 0
                  ? 15
                  : civHat === 1
                    ? 14
                    : 0;
    const clipUnderHat = (m) => {
      if (!brimY) return;
      const above = mask();
      rect(above, 0, 0, W - 1, brimY - 1);
      sub(m, above); // nothing shows above the brim
      const wide = mask();
      rect(wide, 0, brimY, cx - headRx - 4, brimY + 5);
      rect(wide, cx + headRx + 4, brimY, W - 1, brimY + 5);
      sub(m, wide); // and nothing bulges out beside it
    };

    // ----- back hair -----
    let hs =
      theme === "vampire"
        ? 0
        : theme === "punk"
          ? 5
          : theme === "wizard"
            ? 3
            : ["knight", "robot", "astronaut", "alien", "ninja"].includes(theme)
              ? 10
              : ri(0, 11);
    if (brimY) hs = { 0: 0, 1: 0, 2: 0, 3: 3, 4: 3, 5: 0, 6: 0, 7: 0, 8: 3, 9: 3, 10: 10, 11: 0 }[hs]; // under a hat: short, long both sides, or none
    const backM = mask();
    if (hs === 3) {
      ell(backM, cx, 22, headRx + 3.5, 15);
      rect(backM, cx - headRx - 3, 22, cx + headRx + 3, 36);
      ell(backM, cx, 36, headRx + 3.5, 6);
    } // long, rounded ends
    if (hs === 4) {
      ell(backM, cx, 18, headRx + 4.5, 15);
    } // big curly
    if (hs === 8) {
      ell(backM, cx, 22, headRx + 3, 14);
      rect(backM, cx - headRx - 3, 22, cx + headRx + 3, 31);
    } // bob
    if (hs === 9) {
      ell(backM, cx + headRx + 0.5, 22, 4, 8);
      ell(backM, cx + headRx + 2.5, 30, 3, 7);
    } // ponytail, attached at the crown
    sub(backM, headM);
    clipUnderHat(backM);
    render(backM, hair, { light: 0, shadow: 3 });

    // ----- body / costume -----
    render(bodyM, cloth, { light: 1, shadow: 3 });
    const collar = ri(0, 3);
    if (theme === "civilian") {
      if (collar === 1) {
        const v = mask();
        tri(v, 18, 34, 30, 34, 24, 40);
        paint(v, skin.d);
        const e = mask();
        tri(e, 17, 34, 31, 34, 24, 41);
        sub(e, v);
        paint(e, cloth.o);
      } // v-neck
      if (collar === 2) {
        const c = mask();
        ell(c, 24, 35, 9, 3.5);
        const i = mask();
        ell(i, 24, 34.5, 6.5, 2.2);
        sub(c, i);
        sub(c, neckM);
        render(c, tones(mix(clothBase, "#ffffff", 0.45)), { light: 0, shadow: 0 });
      } // collar
      if (collar === 3) {
        for (let y = 38; y < H; y += 3)
          for (let x = 0; x < W; x++) if (get(x, y) === cloth.b || get(x, y) === cloth.d) put(x, y, cloth.o);
      } // stripes
    }
    if (theme === "knight") {
      const steel = tones("#b9c0cc");
      render(bodyM, steel, { light: 2, shadow: 4 });
      const pl = mask();
      ell(pl, 10, 39, 7, 5.5);
      ell(pl, 38, 39, 7, 5.5);
      sub(pl, neckM);
      render(pl, steel, { light: 2, shadow: 3 });
      const chest = mask();
      rect(chest, 19, 37, 29, 47);
      render(chest, tones("#9aa3b1"), { light: 1, shadow: 3 });
      put(24, 40, "#d84a4a");
      put(24, 41, "#d84a4a");
      put(23, 41, "#d84a4a");
      put(25, 41, "#d84a4a");
      put(24, 42, "#d84a4a");
    }
    if (theme === "wizard") {
      const robe = tones(pick(["#3f4fd8", "#5a3fb8", "#2c6fb0"]));
      render(bodyM, robe, { light: 1, shadow: 4 });
      const tr = mask();
      rect(tr, 22, 36, 26, 47);
      paint(tr, robe.d);
      put(13, 42, "#f2d34b");
      put(35, 40, "#f2d34b");
    }
    if (theme === "robot") {
      const metal = tones("#c7ccd6");
      render(bodyM, metal, { light: 2, shadow: 4 });
      const panel = mask();
      rect(panel, 19, 38, 29, 46);
      render(panel, tones("#8e97a6"), { light: 0, shadow: 2 });
      put(22, 41, "#3bd47a");
      put(26, 41, "#d84a4a");
      line(43, 21, 27, "#5a6270");
    }
    if (theme === "astronaut") {
      const suit = tones("#f1f1f4");
      render(bodyM, suit, { light: 1, shadow: 4 });
      const ring = mask();
      ell(ring, 24, 36, 11, 4);
      const ri2 = mask();
      ell(ri2, 24, 36, 9, 2.5);
      sub(ring, ri2);
      render(ring, tones("#8e97a6"), { light: 0, shadow: 0 });
      put(13, 42, "#d84a4a");
      put(14, 42, "#3f70d8");
      put(13, 43, "#f2d34b");
      put(14, 43, "#3cae6d");
    }
    if (theme === "elf") {
      const tun = tones(pick(["#3cae6d", "#5a8a3a", "#7a9a4a"]));
      render(bodyM, tun, { light: 1, shadow: 3 });
      const v = mask();
      tri(v, 19, 34, 29, 34, 24, 40);
      paint(v, skin.d);
      line(41, 16, 32, tones("#8a5535").o);
    }
    if (theme === "vampire") {
      const suit = tones("#1e1a24");
      render(bodyM, suit, { light: 1, shadow: 0 });
      const cape = mask();
      tri(cape, 6, 47, 22, 30, 4, 30);
      tri(cape, 42, 47, 26, 30, 44, 30);
      sub(cape, headM);
      render(cape, tones("#7a1c2e"), { light: 0, shadow: 3 });
      const sh = mask();
      tri(sh, 21, 36, 27, 36, 24, 44);
      paint(sh, "#f4f0f6");
      put(24, 38, "#c8102e");
      put(24, 39, "#c8102e");
    }
    if (theme === "royal") {
      const gown = tones(pick(["#e2b8e8", "#f2c6d4", "#c6d8f2", "#f5e1a4"]));
      render(bodyM, gown, { light: 1, shadow: 3 });
      const neck2 = mask();
      ell(neck2, 24, 34, 9.5, 4);
      sub(neck2, neckM);
      paint(neck2, skin.b);
      for (let x = 15; x <= 33; x++) if (get(x, 37) === gown.b || get(x, 37) === gown.l) put(x, 37, gown.o);
      put(24, 39, "#d84a4a");
    }
    if (theme === "detective") {
      let cb = "#4c4c56";
      for (let k = 0; k < 6; k++) {
        cb = pick(["#8a6f4e", "#6b5a48", "#4c4c56", "#3a4a5a", "#5a3a3a"]);
        if (dist(cb, hairBase) > 90) break;
      }
      const coat = tones(cb);
      render(bodyM, coat, { light: 1, shadow: 4 });
      const lap = mask();
      tri(lap, 17, 34, 24, 34, 21, 44);
      tri(lap, 31, 34, 24, 34, 27, 44);
      render(lap, tones(mix(coat.b, INK, 0.2)), { light: 0, shadow: 0 });
      const sh = mask();
      tri(sh, 21, 34, 27, 34, 24, 42);
      paint(sh, "#f1f1f4");
      put(24, 37, "#7a1c2e");
      put(24, 38, "#7a1c2e");
    }
    if (theme === "pirate") {
      const sh = tones("#f1f1f4");
      render(bodyM, sh, { light: 1, shadow: 3 });
      for (let y = 36; y < H; y += 3)
        for (let x = 0; x < W; x++) if (get(x, y) === sh.b || get(x, y) === sh.l) put(x, y, "#c8373f");
      const vest = mask();
      tri(vest, 6, 47, 19, 33, 4, 33);
      tri(vest, 42, 47, 29, 33, 44, 33);
      sub(vest, headM);
      render(vest, tones("#3a2a22"), { light: 0, shadow: 3 });
    }
    if (theme === "ninja") {
      const suit = tones("#25222b");
      render(bodyM, suit, { light: 1, shadow: 0 });
      const sash = mask();
      rect(sash, 8, 40, 40, 42);
      render(sash, tones("#c8373f"), { light: 0, shadow: 0 });
    }
    if (theme === "chef") {
      const jk = tones("#f6f6f8");
      render(bodyM, jk, { light: 1, shadow: 3 });
      for (const y of [37, 41, 45]) {
        put(22, y, "#2b1f33");
        put(26, y, "#2b1f33");
      }
      const lap = mask();
      tri(lap, 17, 34, 24, 34, 22, 42);
      tri(lap, 31, 34, 24, 34, 26, 42);
      render(lap, tones("#dcdce2"), { light: 0, shadow: 0 });
    }
    if (theme === "alien") {
      const suit = tones(pick(["#d8dbe6", "#4a4f66", "#6bb5d9"]));
      render(bodyM, suit, { light: 1, shadow: 3 });
      const ring = mask();
      ell(ring, 24, 36, 10, 3.5);
      const ri2 = mask();
      ell(ri2, 24, 36, 8, 2);
      sub(ring, ri2);
      render(ring, tones("#8e97a6"), { light: 0, shadow: 0 });
    }
    if (theme === "punk") {
      const lea = tones("#25222b");
      render(bodyM, lea, { light: 2, shadow: 0 });
      for (const x of [9, 12, 36, 39]) put(x, 38, "#d9dbe0");
      for (const x of [10, 13, 35, 38]) put(x, 41, "#d9dbe0");
      const sh = mask();
      tri(sh, 20, 35, 28, 35, 24, 45);
      paint(sh, pick(["#d84a4a", "#f2c94c", "#f1f1f4"]));
    }

    // ----- neck (in shadow of the chin) -----
    paint(neckM, skin.d);
    line(36, 21, 27, skin.o);
    put(21, 28, skin.o);
    put(27, 28, skin.o);
    for (let y = 28; y <= 36; y++) {
      put(21, y, skin.o);
      put(27, y, skin.o);
    }

    // ----- head -----
    render(headM, skin, { light: 2, shadow: 3 });
    // ears (pointy for elves)
    const earM = mask();
    if (theme === "elf") {
      tri(earM, 14, 19, 14, 24, 9, 16);
      tri(earM, 34, 19, 34, 24, 39, 16);
    } else if (theme !== "robot") {
      ell(earM, 13.5, 21, 2, 2.6);
      ell(earM, 34.5, 21, 2, 2.6);
    }
    render(earM, skin, { light: 0, shadow: 1 });
    if (theme !== "robot") {
      put(14, 21, skin.d);
      put(33, 21, skin.d);
    }

    // ----- eyes -----
    const eyeY = 21,
      eLx = 17,
      eRx = 27; // 4-wide sclera boxes
    const irisBase = pick([
      "#3a6fc4",
      "#3f8a5a",
      "#6b4a2a",
      "#2b2b33",
      "#8a5a3a",
      "#5a7fa8",
      "#7a5ab0",
      "#c98c2a",
    ]);
    const irisD = mix(irisBase, INK, 0.45),
      irisL = mix(irisBase, "#ffffff", 0.35);
    const eyeStyle = theme === "robot" ? 9 : theme === "alien" ? 8 : theme === "astronaut" ? 0 : ri(0, 4);
    const drawEye = (x, flip) => {
      const outer = flip ? x + 3 : x;
      if (eyeStyle === 3) {
        // happy closed
        put(x, eyeY + 1, skin.o);
        put(x + 1, eyeY, skin.o);
        put(x + 2, eyeY, skin.o);
        put(x + 3, eyeY + 1, skin.o);
        put(x + 1, eyeY + 1, skin.d);
        put(x + 2, eyeY + 1, skin.d);
        return;
      }
      const tall = eyeStyle === 4 ? 3 : 4; // narrow eyes
      const top = eyeStyle === 4 ? eyeY + 1 : eyeY;
      for (let yy = top; yy < top + tall; yy++) line(yy, x, x + 3, "#ffffff");
      put(x, top, skin.o);
      put(x + 3, top, skin.o); // rounded top corners
      put(x, top + tall - 1, skin.d);
      put(x + 3, top + tall - 1, skin.d);
      line(top - 1, x, x + 3, skin.o);
      put(outer, top - 1, skin.o);
      put(outer + (flip ? 1 : -1), top, skin.o); // lash line
      line(top + tall, x + 1, x + 2, skin.d); // lower lid
      // iris 2 wide, 3 tall (or 2 tall for narrow), biased to inner side
      const ixs = x + 1;
      const ih = eyeStyle === 4 ? 2 : 3,
        iy = eyeStyle === 4 ? top : top + 1;
      for (let yy = iy; yy < iy + ih; yy++) {
        put(ixs, yy, irisBase);
        put(ixs + 1, yy, irisBase);
      }
      if (ih === 3) {
        put(ixs, iy + 2, irisD);
        put(ixs + 1, iy + 2, irisD);
        put(ixs + (flip ? 1 : 0), iy + 1, INK);
        put(ixs + (flip ? 0 : 1), iy, "#ffffff");
      } else {
        put(ixs, iy + 1, INK);
        put(ixs + 1, iy, "#ffffff");
      }
      if (eyeStyle === 2) {
        line(top, x, x + 3, skin.o);
      } // half-lidded
    };
    if (eyeStyle === 8) {
      // alien: large almond eyes
      for (const [x, fl] of [
        [18.5, 1],
        [29.5, -1],
      ]) {
        const e = mask();
        ell(e, x, 22, 3.6, 4.6);
        render(e, tones("#141018"), { light: 0, shadow: 0, outline: false });
        put(Math.round(x) - fl, 19, "#ffffff");
        put(Math.round(x) - fl, 20, mix("#141018", "#ffffff", 0.35));
      }
    } else if (eyeStyle === 9) {
      // robot: two glowing eye slots
      const glow = pick(["#d8262e", "#3bd47a", "#3f88d4", "#f2c94c"]);
      for (const x of [eLx, eRx]) {
        const slot = mask();
        rect(slot, x - 1, eyeY, x + 4, eyeY + 3);
        render(slot, tones("#3a3f4a"), { light: 0, shadow: 0 });
        line(eyeY + 1, x, x + 3, glow);
        line(eyeY + 2, x, x + 3, mix(glow, INK, 0.3));
        put(x, eyeY + 1, mix(glow, "#ffffff", 0.5));
      }
    } else {
      drawEye(eLx, false);
      drawEye(eRx, true);
    }
    // brows
    if (eyeStyle !== 9 && eyeStyle !== 8) {
      const bs = ri(0, 3),
        bc = theme === "wizard" ? tones("#c9c9d0").d : hair.o,
        by = eyeY - 3;
      if (bs === 0) {
        line(by, eLx, eLx + 3, bc);
        line(by, eRx, eRx + 3, bc);
      } else if (bs === 1) {
        put(eLx, by + 1, bc);
        line(by, eLx + 1, eLx + 3, bc);
        put(eLx + 4, by + 1, bc);
        put(eRx - 1, by + 1, bc);
        line(by, eRx, eRx + 2, bc);
        put(eRx + 3, by + 1, bc);
      } else if (bs === 2) {
        line(by, eLx, eLx + 3, bc);
        put(eLx + 4, by + 1, bc);
        line(by, eRx, eRx + 3, bc);
        put(eRx - 1, by + 1, bc);
      } else {
        line(by - 1, eLx + 1, eLx + 3, bc);
        put(eLx, by, bc);
        line(by - 1, eRx, eRx + 2, bc);
        put(eRx + 3, by, bc);
      }
    }
    // nose
    if (theme !== "robot") {
      put(24, 26, skin.d);
      put(24, 27, skin.d);
      put(23, 27, skin.d);
      if (chance(0.5)) put(25, 27, skin.o);
    }
    // cheeks
    if (theme !== "robot" && chance(0.4)) {
      const bl = mix(skinBase, "#ff6b8a", theme === "vampire" ? 0.25 : 0.4);
      line(27, 16, 18, bl);
      line(27, 30, 32, bl);
      put(17, 28, bl);
      put(31, 28, bl);
    } else if (chance(0.3)) {
      for (const [x, y] of [
        [16, 27],
        [18, 28],
        [17, 29],
        [30, 27],
        [32, 28],
        [31, 29],
      ])
        put(x, y, skin.d);
    }
    // mouth
    const ms = theme === "vampire" ? 6 : theme === "robot" ? -1 : ri(0, 5),
      my = 28;
    if (ms === 0) {
      put(21, my, skin.o);
      put(22, my + 1, skin.o);
      line(my + 1, 23, 25, skin.o);
      put(26, my + 1, skin.o);
      put(27, my, skin.o);
    } else if (ms === 1) {
      line(my + 1, 22, 26, skin.o);
    } else if (ms === 2) {
      line(my + 1, 23, 25, skin.o);
      put(22, my + 1, mix(skinBase, "#8a2f3a", 0.5));
      put(26, my + 1, mix(skinBase, "#8a2f3a", 0.5));
    } else if (ms === 3) {
      line(my, 22, 26, skin.o);
      line(my + 1, 22, 26, "#c9484e");
      line(my + 1, 23, 25, "#ffffff");
      line(my + 2, 22, 26, skin.o);
    } else if (ms === 4) {
      put(21, my, skin.o);
      line(my + 1, 22, 26, skin.o);
      put(27, my, skin.o);
      line(my + 1, 22, 26, "#ffffff");
      line(my + 2, 22, 26, skin.o);
      put(22, my + 1, skin.o);
      put(26, my + 1, skin.o);
    } else if (ms === 5) {
      put(22, my + 1, skin.o);
      line(my, 23, 25, skin.o);
      put(26, my + 1, skin.o);
    } else {
      put(21, my, skin.o);
      line(my + 1, 22, 26, skin.o);
      put(27, my, skin.o);
      put(22, my + 1, "#ffffff");
      put(26, my + 1, "#ffffff");
      put(22, my + 2, "#ffffff");
      put(26, my + 2, "#ffffff");
    }
    // facial hair
    const fh =
      theme === "wizard"
        ? 3
        : (theme === "civilian" || theme === "detective" || theme === "knight") && chance(0.3)
          ? ri(1, 3)
          : 0;
    if (fh === 1) {
      line(29, 20, 22, hair.b);
      line(29, 26, 28, hair.b);
      put(19, 30, hair.d);
      put(29, 30, hair.d);
    } else if (fh === 2) {
      const g = mask();
      ell(g, 24, 34, 3.5, 3);
      sub(g, neckM);
      render(g, hair, { light: 0, shadow: 1 });
    } else if (fh === 3) {
      const bd = mask();
      if (theme === "wizard") {
        ell(bd, 24, 34, 8, 6);
        rect(bd, 18, 34, 30, 40);
        ell(bd, 24, 41, 5, 5);
      } else {
        ell(bd, cx, 26, headRx, 9);
      }
      const cut = mask();
      ell(cut, cx, 22, headRx - 1.5, 7.5);
      rect(cut, 20, 28, 28, 32);
      sub(bd, cut);
      const t = theme === "wizard" ? tones("#f5efe0") : hair;
      render(bd, t, { light: 1, shadow: 3 });
      if (ms === 0) {
        put(21, my, skin.o);
        put(22, my + 1, skin.o);
        line(my + 1, 23, 25, skin.o);
        put(26, my + 1, skin.o);
        put(27, my, skin.o);
      } else line(my + 1, 22, 26, skin.o);
    }

    if (theme === "ninja") {
      const hood = tones("#25222b");
      const m = mask();
      ell(m, cx, 24, headRx + 0.3, headRy - 0.5);
      const up = mask();
      rect(up, 0, 0, W - 1, 25);
      sub(m, up);
      render(m, hood, { light: 0, shadow: 3 }); // mask over the lower face
      const top = mask();
      ell(top, cx, 13, headRx + 1.2, 11);
      const face = mask();
      rect(face, cx - headRx + 1, 18, cx + headRx - 1, 30);
      sub(top, face);
      const below = mask();
      rect(below, 0, 19, W - 1, H - 1);
      sub(top, below);
      add(
        top,
        (() => {
          const sides = mask();
          rect(sides, cx - headRx - 1, 16, cx - headRx + 1, 30);
          rect(sides, cx + headRx - 1, 16, cx + headRx + 1, 30);
          return sides;
        })()
      );
      render(top, hood, { light: 2, shadow: 3 }); // hood over the crown and temples
      const band = mask();
      rect(band, cx - headRx - 1, 15, cx + headRx + 1, 17);
      render(band, tones("#c8373f"), { light: 0, shadow: 0 });
      const tail = mask();
      tri(tail, cx + headRx, 15, cx + headRx + 8, 13, cx + headRx + 7, 20);
      render(tail, tones("#c8373f"), { light: 0, shadow: 1 });
    }
    const patch = theme === "pirate" && chance(0.7);

    // ----- front hair -----
    const frontM = mask();
    const foreheadCut = () => {
      const c = mask();
      ell(c, cx, 27, headRx - 1.2, 11.5);
      return c;
    };
    const capShape = (ry = 11, rx = headRx + 1.2) => {
      ell(frontM, cx, 12, rx, ry);
      sub(frontM, foreheadCut());
    };
    if (hs === 0) capShape();
    else if (hs === 1) {
      ell(frontM, cx, 12, headRx + 0.3, 10);
      const c = mask();
      ell(c, cx, 25, headRx - 0.8, 11);
      sub(frontM, c);
    } // buzz
    else if (hs === 2) {
      capShape();
      const sw = mask();
      tri(sw, cx - headRx - 1, 13, cx + 4, 11, cx + headRx + 1, 19);
      add(frontM, sw);
      sub(frontM, shift(foreheadCut(), 0, 3));
    } // swept
    else if (hs === 3) {
      capShape(11.5);
      if (!brimY) {
        tri(frontM, cx - headRx - 3, 12, cx - headRx + 1, 12, cx - headRx - 1, 27);
        tri(frontM, cx + headRx + 3, 12, cx + headRx - 1, 12, cx + headRx + 1, 27);
      }
    } // long; side locks only when no hat
    else if (hs === 4) {
      ell(frontM, cx, 11, headRx + 4.5, 12);
      sub(frontM, foreheadCut());
    } // curly
    else if (hs === 5) {
      rect(frontM, 22, 0, 26, 12);
      tri(frontM, 21, 12, 27, 12, 24, -4);
      ell(frontM, cx, 12, headRx + 0.3, 10);
      const c = mask();
      ell(c, cx, 25, headRx - 0.8, 11);
      sub(frontM, c);
    } // mohawk
    else if (hs === 6) {
      capShape();
      ell(frontM, cx, 5, 4.5, 4);
    } // bun
    else if (hs === 7) {
      capShape();
      for (let i = -2; i <= 2; i++)
        tri(frontM, cx + i * 4 - 2.2, 10, cx + i * 4 + 2.2, 10, cx + i * 4 + i, 3 + Math.abs(i) * 0.6);
    } // spiky
    else if (hs === 8) {
      capShape(11.5);
      rect(frontM, cx - headRx + 1, 12, cx + headRx - 1, 17);
    } // bob with fringe
    else if (hs === 9) capShape();
    else if (hs === 10) {
    } // bald
    else if (hs === 11) {
      ell(frontM, cx, 10.5, headRx - 2, 9);
      sub(frontM, foreheadCut());
    } // undercut
    // strand notches along the fringe for a hand-drawn edge
    if (hs !== 10 && hs !== 1 && hs !== 11) {
      for (let i = 0; i < 4; i++) {
        const nx = cx - 8 + i * 5 + ri(-1, 1);
        const n = mask();
        tri(n, nx - 1.5, 18, nx + 1.5, 18, nx, 14 + ri(0, 1));
        const keep = shift(frontM, 0, -4);
        for (let y = 0; y < H; y++)
          for (let x = 0; x < W; x++) if (n[y][x] && keep[y][x]) frontM[y][x] = false;
      }
    }
    {
      const eyes = mask();
      rect(eyes, 15, 18, 33, 27);
      sub(frontM, eyes);
    }
    clipUnderHat(frontM);
    render(frontM, hair, { light: 2, shadow: 3 });
    // hair strand lines
    if (hs !== 10)
      for (let i = 0; i < 3; i++) {
        const sx = cx - 7 + i * 6 + ri(-1, 1);
        for (let y = Math.max(9, brimY); y <= 14; y++) if (get(sx, y) === hair.b) put(sx, y, hair.d);
      }

    // ----- glasses -----
    const gl =
      theme === "punk"
        ? 2
        : theme === "detective" || theme === "alien" || theme === "robot" || patch
          ? 0
          : chance(0.22)
            ? ri(1, 2)
            : 0;
    const frameC = pick(["#2b1f33", "#5a3a1e", "#c8463a", "#2e5c9a", "#d9a520"]);
    if (gl === 1) {
      for (const x of [eLx, eRx]) {
        line(eyeY - 1, x - 1, x + 4, frameC);
        line(eyeY + 4, x - 1, x + 4, frameC);
        for (let y = eyeY; y <= eyeY + 3; y++) {
          put(x - 1, y, frameC);
          put(x + 4, y, frameC);
        }
      }
      line(eyeY + 1, eLx + 5, eRx - 2, frameC);
    }
    if (gl === 2) {
      for (const x of [eLx, eRx])
        for (let y = eyeY; y <= eyeY + 3; y++) line(y, x - 1, x + 4, y === eyeY ? "#3a3a48" : "#1c1826");
      line(eyeY + 1, eLx + 5, eRx - 2, "#1c1826");
    }

    // ----- headwear -----
    if (theme === "knight") {
      const helm = mask();
      ell(helm, cx, 16, headRx + 2, 13);
      const open = mask();
      rect(open, 15, 18, 33, 27);
      sub(helm, open);
      const below = mask();
      rect(below, 0, 28, 47, 47);
      sub(helm, below);
      render(helm, tones("#c2c8d3"), { light: 2, shadow: 4 });
      const crest = mask();
      rect(crest, 23, 1, 25, 8);
      tri(crest, 21, 8, 27, 8, 24, 1);
      render(crest, tones("#d84a4a"), { light: 1, shadow: 2 });
    }
    if (theme === "wizard") {
      const hatC = tones(pick(["#3f4fd8", "#5a3fb8", "#2c6fb0"]));
      const hat = mask();
      tri(hat, 10, 15, 38, 15, 27, 1);
      const brim = mask();
      ell(brim, cx, 15, headRx + 6, 3);
      render(brim, hatC, { light: 1, shadow: 2 });
      render(hat, hatC, { light: 2, shadow: 4 });
      put(27, 6, "#f2d34b");
      put(21, 9, "#f2d34b");
      put(26, 11, "#f2d34b");
    }
    if (theme === "robot") {
      // seam across the face plate, antenna, bolt ears, speaker grille instead of a mouth
      line(17, cx - headRx + 2, cx + headRx - 2, skin.o);
      for (let y = 8; y <= 16; y++) put(cx, y, skin.d);
      put(24, 5, skin.o);
      put(24, 4, skin.o);
      put(24, 3, "#d84a4a");
      put(23, 3, "#d84a4a");
      put(25, 3, "#d84a4a");
      put(24, 2, "#d84a4a");
      for (const x of [13, 34]) {
        put(x, 20, skin.o);
        put(x + 1, 20, skin.o);
        put(x, 22, skin.o);
        put(x + 1, 22, skin.o);
      }
      const mouth = mask();
      rect(mouth, 20, 28, 28, 31);
      render(mouth, tones("#3a3f4a"), { light: 0, shadow: 0 });
      for (let x = 21; x <= 27; x += 2) {
        put(x, 29, "#5a6270");
        put(x, 30, "#5a6270");
      }
      put(24, 26, skin.b);
      put(24, 27, skin.b);
      put(23, 27, skin.b);
      put(25, 27, skin.b); // no nose
    }
    if (theme === "astronaut") {
      const helm = mask();
      ell(helm, cx, 18, headRx + 4, headRy + 3.5);
      const inner = mask();
      ell(inner, cx, 18, headRx + 2, headRy + 1.5);
      sub(helm, inner);
      render(helm, tones("#f1f1f4"), { light: 2, shadow: 3 });
      const vis = mask();
      ell(vis, cx, 19, headRx + 1.5, headRy + 1);
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++)
          if (vis[y][x] && !helm[y][x]) put(x, y, mix(get(x, y) || bg0, "#3a4a8a", 0.28));
      const refl = mask();
      ell(refl, cx - 5, 12, 5, 3.5);
      const rc = copy(refl);
      sub(rc, shift(refl, 1, 2));
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) if (rc[y][x] && vis[y][x]) put(x, y, mix(get(x, y), "#ffffff", 0.55));
      put(cx + 6, 25, mix(get(cx + 6, 25) || bg0, "#ffffff", 0.5));
      put(cx + 7, 26, mix(get(cx + 7, 26) || bg0, "#ffffff", 0.4));
    }

    if (theme === "royal") {
      const cr = mask();
      rect(cr, 15, 5, 33, 10);
      const cut = mask();
      for (let i = 0; i < 5; i++) tri(cut, 15 + i * 4.5, 5, 19.5 + i * 4.5, 5, 17.2 + i * 4.5, 8);
      sub(cr, cut);
      render(cr, tones("#f0c040"), { light: 1, shadow: 2 });
      put(20, 9, "#d84a4a");
      put(24, 9, "#3f70d8");
      put(28, 9, "#3cae6d");
    }
    if (theme === "detective") {
      const hatC = tones(pick(["#5a4636", "#3a3a44", "#6b5a48"]));
      const brim = mask();
      ell(brim, cx, 15, headRx + 6, 3);
      const crown = mask();
      ell(crown, cx, 10, headRx, 7.5);
      const below = mask();
      rect(below, 0, 15, 47, 47);
      sub(crown, below);
      render(brim, hatC, { light: 1, shadow: 2 });
      render(crown, hatC, { light: 2, shadow: 3 });
      line(13, cx - headRx + 1, cx + headRx - 1, mix(hatC.b, INK, 0.5));
    }
    if (theme === "pirate") {
      const k = ri(0, 1);
      if (k === 0) {
        const hatC = tones("#2b2430");
        const crown = mask();
        ell(crown, cx, 9, headRx - 1, 7);
        const below = mask();
        rect(below, 0, 14, 47, 47);
        sub(crown, below);
        const brim = mask();
        tri(brim, cx - headRx - 6, 14, cx + headRx + 6, 14, cx, 3);
        tri(brim, cx - headRx - 6, 14, cx - headRx - 2, 5, cx - 2, 14);
        tri(brim, cx + headRx + 6, 14, cx + headRx + 2, 5, cx + 2, 14);
        sub(brim, crown);
        render(brim, hatC, { light: 1, shadow: 3 });
        render(crown, hatC, { light: 2, shadow: 3 });
        line(13, cx - headRx - 4, cx + headRx + 4, "#e2b13c");
        put(cx, 9, "#f1f1f4");
        put(cx - 1, 10, "#f1f1f4");
        put(cx + 1, 10, "#f1f1f4");
        put(cx, 11, "#f1f1f4");
      } else {
        const bc = tones(pick(["#c8373f", "#2f4f8a", "#2f6b4a"]));
        const m = mask();
        ell(m, cx, 12, headRx + 1.2, 8.5);
        const below = mask();
        rect(below, 0, 15, 47, 47);
        sub(m, below);
        render(m, bc, { light: 2, shadow: 3 });
        const tail = mask();
        tri(tail, cx + headRx, 12, cx + headRx + 9, 10, cx + headRx + 6, 20);
        render(tail, bc, { light: 0, shadow: 2 });
        for (let x = cx - 6; x <= cx + 6; x += 4) put(x, 9, bc.l);
      }
    }
    if (theme === "chef") {
      const t = tones("#f6f6f8");
      const puff = mask();
      ell(puff, cx - 5, 7, 6, 4);
      ell(puff, cx + 5, 7, 6, 4);
      ell(puff, cx, 5, 7, 4);
      const band = mask();
      rect(band, cx - headRx + 1, 6, cx + headRx - 1, 13);
      add(puff, band);
      render(puff, t, { light: 2, shadow: 3 });
      line(13, cx - headRx + 1, cx + headRx - 1, t.o);
    }
    if (theme === "cat") {
      const ec = tones(hairBase);
      for (const [x0, x1, tip] of [
        [cx - headRx - 1, cx - 3, cx - 8],
        [cx + 3, cx + headRx + 1, cx + 8],
      ]) {
        const e = mask();
        tri(e, x0, 11, x1, 9, tip, -1);
        render(e, ec, { light: 1, shadow: 2 });
        const inner = mask();
        tri(inner, x0 + 2.5, 9.5, x1 - 2.5, 8.5, tip, 2.5);
        paint(inner, mix(skinBase, "#ff8fb0", 0.5));
      }
    }
    if (civHat >= 0) {
      const hatC = tones(pick(["#2f4f8a", "#8a2f3a", "#2f6b4a", "#3a3a44", "#e2b13c", "#d85a2a"]));
      const k = civHat;
      if (k === 0) {
        const m = mask();
        ell(m, cx, 12, headRx + 2, 9);
        const below = mask();
        rect(below, 0, 15, 47, 47);
        sub(m, below);
        render(m, hatC, { light: 2, shadow: 3 });
        line(15, cx - headRx - 1, cx + headRx + 1, hatC.d);
        line(16, cx - headRx - 1, cx + headRx + 1, hatC.o);
      } else {
        const m = mask();
        ell(m, cx, 12, headRx + 1, 8.5);
        const below = mask();
        rect(below, 0, 15, 47, 47);
        sub(m, below);
        render(m, hatC, { light: 2, shadow: 3 });
        const brim = mask();
        rect(brim, cx - headRx, 14, cx + headRx + 6, 15);
        render(brim, hatC, { light: 0, shadow: 0 });
      }
    }

    if (patch) {
      const pm = mask();
      ell(pm, eRx + 1.5, eyeY + 1.5, 3.4, 2.8);
      render(pm, tones("#1a161c"), { light: 0, shadow: 0, outline: false });
      put(eRx, eyeY, "#3a3a48");
      for (let x = eLx - 4; x <= eRx - 1; x++) {
        const y = eyeY - 1 - Math.round((x - (eLx - 4)) / 5);
        put(x, y, "#1a161c");
      }
      for (let x = eRx + 4; x <= cx + headRx; x++) put(x, eyeY - 1, "#1a161c");
    }

    return pixels(grid, backdrop, true);
  }
  // ---------- rubber ducks (offline, 48x48) ----------
  function duckAvatar(r, scene, kitRate) {
    const W = 48,
      H = 48;
    const pick = (a) => a[Math.floor(r() * a.length)];
    const chance = (p) => r() < p;
    const ri = (a, b) => a + Math.floor(r() * (b - a + 1));
    const hex2 = (h) => [
      parseInt(h.slice(1, 3), 16),
      parseInt(h.slice(3, 5), 16),
      parseInt(h.slice(5, 7), 16),
    ];
    const toHex = (v) =>
      "#" +
      v
        .map((n) =>
          Math.max(0, Math.min(255, Math.round(n)))
            .toString(16)
            .padStart(2, "0")
        )
        .join("");
    const mix = (a, b, t) => {
      const A = hex2(a),
        B = hex2(b);
      return toHex(A.map((v, i) => v + (B[i] - v) * t));
    };
    const INK = "#2b1f33";
    const tones = (c, k = 1) => ({
      o: mix(c, INK, 0.62),
      d: mix(c, INK, 0.28 * k),
      b: c,
      l: mix(c, "#ffffff", 0.3 * k),
    });
    const grid = Array.from({ length: H }, () => Array(W).fill(null));
    const inb = (x, y) => x >= 0 && x < W && y >= 0 && y < H;
    const get = (x, y) => (inb(x, y) ? grid[y][x] : null);
    const put = (x, y, c) => {
      if (inb(x, y) && c) grid[y][x] = c;
    };
    const mask = () => Array.from({ length: H }, () => Array(W).fill(false));
    const has = (m, x, y) => inb(x, y) && m[y][x];
    const ell = (m, cx, cy, rx, ry) => {
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const dx = (x + 0.5 - cx) / rx,
            dy = (y + 0.5 - cy) / ry;
          if (dx * dx + dy * dy <= 1) m[y][x] = true;
        }
    };
    const rect = (m, x0, y0, x1, y1) => {
      for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y++)
        for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) m[y][x] = true;
    };
    const tri = (m, x0, y0, x1, y1, x2, y2) => {
      const A = (ax, ay, bx, by, cx, cy) => (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const px = x + 0.5,
            py = y + 0.5;
          const a = A(x0, y0, x1, y1, px, py),
            b = A(x1, y1, x2, y2, px, py),
            c = A(x2, y2, x0, y0, px, py);
          if ((a >= 0 && b >= 0 && c >= 0) || (a <= 0 && b <= 0 && c <= 0)) m[y][x] = true;
        }
    };
    const sub = (m, s) => {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (s[y][x]) m[y][x] = false;
    };
    const add = (m, s) => {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (s[y][x]) m[y][x] = true;
    };
    const copy = (m) => m.map((rw) => rw.slice());
    const shift = (m, dx, dy) => {
      const o = mask();
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) if (m[y][x] && inb(x + dx, y + dy)) o[y + dy][x + dx] = true;
      return o;
    };
    const edge8 = (m, x, y) =>
      has(m, x, y) &&
      [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].some(([dx, dy]) => !has(m, x + dx, y + dy));
    function render(m, t, o = {}) {
      const { light = 2, shadow = 3, outline = true } = o;
      const L = light
        ? (() => {
            const c = copy(m);
            sub(c, shift(m, light, light));
            return c;
          })()
        : null;
      const D = shadow
        ? (() => {
            const c = copy(m);
            sub(c, shift(m, -shadow, -shadow));
            return c;
          })()
        : null;
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          if (!m[y][x]) continue;
          let c = t.b;
          if (D && D[y][x]) c = t.d;
          if (L && L[y][x] && !(D && D[y][x])) c = t.l;
          if (outline && edge8(m, x, y)) c = t.o;
          grid[y][x] = c;
        }
    }
    const paint = (m, c) => {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[y][x]) grid[y][x] = c;
    };
    const line = (y, x0, x1, c) => {
      for (let x = x0; x <= x1; x++) put(x, y, c);
    };
    const vline = (x, y0, y1, c) => {
      for (let y = y0; y <= y1; y++) put(x, y, c);
    };

    // ----- theme, then palette -----
    const collections = {
      classic: [
        "pirate",
        "wizard",
        "knight",
        "astronaut",
        "chef",
        "royal",
        "ninja",
        "viking",
        "cowboy",
        "party",
        "detective",
        "scuba",
        "rockstar",
      ],
      halloween: ["pumpkin", "ghost", "mummy", "skeleton", "witch", "monster", "devil", "angel"],
      animals: ["bee", "ladybug", "panda", "dino", "shark", "frog"],
      food: ["avocado", "sushi", "burger", "pizza", "donut", "icecream"],
      weather: ["cloud", "rain", "sun", "lightning", "snow", "rainbow"],
      jobs: ["firefighter", "police", "doctor", "builder", "lifeguard", "farmer"],
      sports: ["baseball", "football", "boxer", "referee", "tennis", "racer"],
      heroes: ["hero", "villain", "robot", "alien", "dj", "surfer"],
    };
    const theme = chance(kitRate) ? pick(collections[pick(Object.keys(collections))]) : "plain";
    const bodyBase = chance(0.5)
      ? "#f9d640"
      : pick([
          "#f9d640",
          "#ffb347",
          "#ff7a59",
          "#ff5c8a",
          "#c86bd9",
          "#5fa8ff",
          "#4fd1c5",
          "#7ddc6a",
          "#f4f4f6",
          "#3a3a44",
          "#ff9ecf",
          "#b8e986",
          "#ffd1dc",
          "#c9a27a",
        ]);
    const forced = {
      pumpkin: "#ff8c2a",
      ghost: "#f4f4f6",
      mummy: "#efe6d2",
      skeleton: "#f4f4f6",
      witch: "#7ddc6a",
      monster: "#7ddc6a",
      bee: "#f9d640",
      ladybug: "#e63946",
      panda: "#f4f4f6",
      dino: "#4fbf6a",
      shark: "#7fa7c9",
      frog: "#5ec46a",
      avocado: "#8fd27a",
      sushi: "#fafaf7",
      donut: "#ff9ecf",
      cloud: "#8fc4ec",
      snow: "#f4f4f6",
      robot: "#c7ccd6",
      alien: "#8fd27a",
    };
    const body = tones(forced[theme] || bodyBase, 0.9);
    const beakBase = pick(["#ff8c1a", "#ff6f2a", "#ffa33a", "#e8552f"]);
    const beak = tones(beakBase, 0.9);

    const bg0 = scene.colors[1],
      waterY = scene.waterline;
    const water = vista(grid, scene, mix, "duck", scene.night);
    const backdrop = grid.map((row) => row.slice());

    // ----- duck, facing the viewer: chest, wings, head, tuft, beak, eyes -----
    const cx = 24,
      top = 8;
    const bodyM = mask();
    ell(bodyM, cx, 42, 14.5, 13.5);
    rect(bodyM, cx - 14, 42, cx + 14, 47);
    render(bodyM, body, { light: 2, shadow: 4 });
    for (const wx of [cx - 15, cx + 15]) {
      const w = mask();
      ell(w, wx, 42, 4.5, 5);
      render(w, body, { light: 1, shadow: 3 });
    }
    const headM = mask();
    ell(headM, cx, 19, 11.5, 11);
    render(headM, body, { light: 3, shadow: 4 });
    // soften the head/chest seam
    for (let y = 27; y <= 31; y++)
      for (let x = cx - 7; x <= cx + 7; x++)
        if (headM[y][x] && get(x, y) === body.o && bodyM[y + 1][x]) put(x, y, body.d);
    const tuft = mask();
    tri(tuft, cx - 3, top + 1, cx + 1, top + 1, cx - 2, top - 4);
    tri(tuft, cx - 1, top + 1, cx + 4, top + 1, cx + 3, top - 3);
    render(tuft, body, { light: 1, shadow: 1 });
    // pattern
    const pat = ri(0, 4);
    if (pat === 1)
      for (const [x, y] of [
        [cx - 9, 40],
        [cx - 2, 44],
        [cx + 6, 39],
        [cx + 10, 45],
        [cx - 6, 34],
        [cx + 3, 33],
      ]) {
        const m = mask();
        ell(m, x, y, 2, 1.6);
        for (let yy = 0; yy < H; yy++)
          for (let xx = 0; xx < W; xx++)
            if (m[yy][xx] && (get(xx, yy) === body.b || get(xx, yy) === body.l))
              put(xx, yy, mix(bodyBase, "#ffffff", 0.55));
      }
    if (pat === 2)
      for (let y = 33; y < 48; y += 3)
        for (let x = 0; x < W; x++) if (get(x, y) === body.b || get(x, y) === body.l) put(x, y, body.d);
    if (pat === 3)
      for (const [x, y] of [
        [cx - 7, 38],
        [cx + 1, 42],
        [cx + 8, 37],
      ]) {
        put(x, y - 1, "#ffffff");
        put(x - 1, y, "#ffffff");
        put(x, y, "#ffffff");
        put(x + 1, y, "#ffffff");
        put(x, y + 1, "#ffffff");
      }
    // beak: wide flat oval with a lower half in shade
    const beakM = mask();
    ell(beakM, cx, 25, 7, 3.6);
    render(beakM, beak, { light: 1, shadow: 2 });
    line(26, cx - 5, cx + 5, beak.d);
    put(cx - 3, 23, beak.l);
    put(cx - 2, 23, beak.l);
    put(cx - 1, 23, beak.l);
    put(cx - 2, 24, mix(beakBase, INK, 0.12));
    put(cx + 2, 24, mix(beakBase, INK, 0.12));
    // eyes
    const eyeStyle = ri(0, 3),
      ey = 17;
    const drawEye = (ex, dir) => {
      if (eyeStyle === 2) {
        put(ex - 2, ey + 1, INK);
        put(ex - 1, ey, INK);
        put(ex, ey, INK);
        put(ex + 1, ey, INK);
        put(ex + 2, ey + 1, INK);
        return;
      } // happy
      if (eyeStyle === 1) {
        put(ex, ey - 1, INK);
        put(ex - 1, ey, INK);
        put(ex, ey, INK);
        put(ex + 1, ey, INK);
        put(ex, ey + 1, INK);
        put(ex + 1, ey - 1, "#ffffff");
        return;
      } // dot
      const e = mask();
      ell(e, ex, ey, 3.4, 3.6);
      render(e, { o: body.o, d: "#ffffff", b: "#ffffff", l: "#ffffff" }, { light: 0, shadow: 0 });
      const px = eyeStyle === 3 ? ex + dir : ex,
        py = eyeStyle === 3 ? ey + 1 : ey;
      put(px, py, INK);
      put(px + 1, py, INK);
      put(px, py + 1, INK);
      put(px + 1, py + 1, INK);
      put(px + 1, py - 1, "#ffffff");
      put(px, py + 2, mix(INK, "#ffffff", 0.25));
    };
    const eL = cx - 5,
      eR = cx + 5;
    drawEye(eL, 1);
    drawEye(eR, 1);
    if (chance(0.35)) {
      const bl = mix(bodyBase, "#ff6b8a", 0.5);
      line(22, cx - 10, cx - 8, bl);
      line(22, cx + 8, cx + 10, bl);
    }
    const brow = ri(0, 3);
    if (brow === 1) {
      line(ey - 5, eL - 2, eL + 2, body.o);
      line(ey - 5, eR - 2, eR + 2, body.o);
    }
    if (brow === 2) {
      put(eL - 2, ey - 6, body.o);
      put(eL - 1, ey - 5, body.o);
      put(eL, ey - 5, body.o);
      put(eL + 1, ey - 4, body.o);
      put(eR + 2, ey - 6, body.o);
      put(eR + 1, ey - 5, body.o);
      put(eR, ey - 5, body.o);
      put(eR - 1, ey - 4, body.o);
    } // stern
    if (brow === 3) {
      put(eL + 2, ey - 6, body.o);
      put(eL + 1, ey - 5, body.o);
      put(eL, ey - 5, body.o);
      put(eL - 1, ey - 4, body.o);
      put(eR - 2, ey - 6, body.o);
      put(eR - 1, ey - 5, body.o);
      put(eR, ey - 5, body.o);
      put(eR + 1, ey - 4, body.o);
    } // worried
    const ex = eL;

    // ----- accessories -----
    const bareHead = ["plain", "devil", "angel", "sun", "rainbow"].includes(theme);
    const accOk =
      bareHead ||
      [
        "wizard",
        "chef",
        "royal",
        "viking",
        "cowboy",
        "party",
        "detective",
        "witch",
        "builder",
        "farmer",
        "baseball",
        "cloud",
        "pizza",
        "icecream",
        "burger",
      ].includes(theme);
    const accList = bareHead
      ? ["glasses", "sunglasses", "monocle", "bowtie", "scarf", "headphones", "necklace"]
      : ["glasses", "sunglasses", "monocle", "bowtie", "scarf", "necklace"];
    const acc = accOk && chance(0.45) ? pick(accList) : "";
    if (acc === "glasses") {
      const c = pick(["#2b1f33", "#c8463a", "#2e5c9a", "#d9a520"]);
      for (const x of [eL, eR]) {
        for (let y = ey - 3; y <= ey + 3; y++) {
          put(x - 4, y, c);
          put(x + 4, y, c);
        }
        line(ey - 4, x - 3, x + 3, c);
        line(ey + 4, x - 3, x + 3, c);
      }
      line(ey, eL + 5, eR - 5, c);
    }
    if (acc === "sunglasses") {
      for (const x of [eL, eR])
        for (let y = ey - 3; y <= ey + 2; y++) line(y, x - 4, x + 4, y === ey - 3 ? "#3a3a48" : "#1c1826");
      line(ey - 1, eL + 5, eR - 5, "#1c1826");
    }
    if (acc === "monocle") {
      const c = "#d9a520";
      for (let y = ey - 3; y <= ey + 3; y++) {
        put(eR - 4, y, c);
        put(eR + 4, y, c);
      }
      line(ey - 4, eR - 3, eR + 3, c);
      line(ey + 4, eR - 3, eR + 3, c);
      for (let y = ey + 5; y <= ey + 10; y++) put(eR + 4, y, c);
    }
    if (acc === "bowtie") {
      const c = tones(pick(["#c8373f", "#2e5c9a", "#2b1f33", "#3cae6d"]));
      const m = mask();
      tri(m, cx - 7, 30, cx, 32, cx - 7, 34);
      tri(m, cx + 7, 30, cx, 32, cx + 7, 34);
      render(m, c, { light: 0, shadow: 1 });
      put(cx, 32, c.l);
    }
    if (acc === "scarf") {
      const c = tones(pick(["#c8373f", "#2e5c9a", "#3cae6d", "#8c5fd8"]));
      const m = mask();
      ell(m, cx, 31, 11, 3.2);
      rect(m, cx + 3, 31, cx + 6, 42);
      render(m, c, { light: 1, shadow: 2 });
      for (let y = 34; y < 42; y += 2) put(cx + 4, y, c.d);
    }
    if (acc === "headphones") {
      const c = tones("#3a3a44");
      const band = mask();
      ell(band, cx, 14, 13, 10);
      const inner = mask();
      ell(inner, cx, 14, 11, 8.5);
      sub(band, inner);
      const below = mask();
      rect(below, 0, 14, 47, 47);
      sub(band, below);
      render(band, c, { light: 0, shadow: 0 });
      const cup = mask();
      ell(cup, cx - 12.5, 18, 2.6, 3.6);
      ell(cup, cx + 12.5, 18, 2.6, 3.6);
      render(cup, c, { light: 1, shadow: 1 });
    }
    if (acc === "necklace") {
      for (let x = cx - 8; x <= cx + 8; x += 2) put(x, 31 + Math.round(2 - Math.abs(x - cx) / 4), "#f2d34b");
      put(cx, 34, "#d84a4a");
    }

    // ----- headwear / themes -----
    if (theme === "pirate") {
      const c = tones("#2b2430");
      const crown = mask();
      ell(crown, cx, top + 1, 9, 5.5);
      const below = mask();
      rect(below, 0, top + 3, 47, 47);
      sub(crown, below);
      const brim = mask();
      tri(brim, cx - 14, top + 4, cx + 14, top + 4, cx, top - 7);
      tri(brim, cx - 14, top + 4, cx - 10, top - 5, cx - 2, top + 4);
      tri(brim, cx + 14, top + 4, cx + 10, top - 5, cx + 2, top + 4);
      sub(brim, crown);
      render(brim, c, { light: 1, shadow: 3 });
      render(crown, c, { light: 2, shadow: 3 });
      line(top + 3, cx - 12, cx + 12, "#e2b13c");
      put(cx, top - 1, "#f1f1f4");
      put(cx - 1, top, "#f1f1f4");
      put(cx + 1, top, "#f1f1f4");
      put(cx, top + 1, "#f1f1f4");
      if (chance(0.6)) {
        const pm = mask();
        ell(pm, eR, ey, 3.8, 3.4);
        paint(pm, "#1a161c");
        for (let x = eL - 5; x <= eR - 3; x++) put(x, ey - 4 - Math.round((eR - 3 - x) / 4), "#1a161c");
        for (let x = eR + 4; x <= cx + 11; x++) put(x, ey - 4, "#1a161c");
      }
    }
    if (theme === "wizard") {
      const bd = mask();
      ell(bd, cx, 31, 7, 5);
      ell(bd, cx, 36, 4, 4);
      const cutb = mask();
      ell(cutb, cx, 25, 7.5, 3.8);
      sub(bd, cutb);
      render(bd, tones("#f5efe0"), { light: 1, shadow: 3 });
      line(28, cx - 6, cx - 4, "#f5efe0");
      line(28, cx + 4, cx + 6, "#f5efe0");
      const c = tones(pick(["#3f4fd8", "#5a3fb8", "#2c6fb0"]));
      const hat = mask();
      tri(hat, cx - 11, top + 3, cx + 11, top + 3, cx + 3, top - 7);
      const brim = mask();
      ell(brim, cx, top + 3, 15, 2.5);
      render(brim, c, { light: 1, shadow: 2 });
      render(hat, c, { light: 2, shadow: 4 });
      put(cx + 2, top - 6, "#f2d34b");
      put(cx - 3, top - 1, "#f2d34b");
      put(cx + 5, top, "#f2d34b");
    }
    if (theme === "knight") {
      const st = tones("#c2c8d3");
      const helm = mask();
      ell(helm, cx, 16, 13, 12);
      const open = mask();
      rect(open, cx - 9, 13, cx + 9, 22);
      sub(helm, open);
      const below = mask();
      rect(below, 0, 26, 47, 47);
      sub(helm, below);
      render(helm, st, { light: 2, shadow: 4 });
      const crest = mask();
      rect(crest, cx - 1, 2, cx + 1, 6);
      render(crest, tones("#d84a4a"), { light: 1, shadow: 2 });
    }
    if (theme === "astronaut") {
      const helm = mask();
      ell(helm, cx, 19, 15, 14.5);
      const inner = mask();
      ell(inner, cx, 19, 13, 12.5);
      sub(helm, inner);
      render(helm, tones("#f1f1f4"), { light: 2, shadow: 3 });
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++)
          if (inner[y][x] && !headM[y][x] && !beakM[y][x] && !tuft[y][x])
            put(x, y, mix(get(x, y) || bg0, "#8fb3ff", 0.35));
    }
    if (theme === "chef") {
      const t = tones("#f6f6f8");
      const puff = mask();
      ell(puff, cx - 5, 6, 6, 3.5);
      ell(puff, cx + 5, 6, 6, 3.5);
      ell(puff, cx, 4, 7, 3.3);
      const band = mask();
      rect(band, cx - 9, top - 3, cx + 9, top + 3);
      add(puff, band);
      render(puff, t, { light: 2, shadow: 3 });
      line(top + 3, cx - 9, cx + 9, t.o);
    }
    if (theme === "royal") {
      const cr = mask();
      rect(cr, cx - 8, top - 4, cx + 8, top + 2);
      const cut = mask();
      for (let i = 0; i < 4; i++)
        tri(cut, cx - 8 + i * 4.2, top - 4, cx - 3.8 + i * 4.2, top - 4, cx - 5.9 + i * 4.2, top - 1);
      sub(cr, cut);
      render(cr, tones("#f0c040"), { light: 1, shadow: 2 });
      put(cx - 4, top + 1, "#d84a4a");
      put(cx, top + 1, "#3f70d8");
      put(cx + 4, top + 1, "#3cae6d");
    }
    if (theme === "devil") {
      const h = tones("#c8373f");
      for (const [x0, x1, tip] of [
        [cx - 10, cx - 6, cx - 10],
        [cx + 6, cx + 10, cx + 10],
      ]) {
        const m = mask();
        tri(m, x0, top + 2, x1, top + 1, tip, top - 6);
        render(m, h, { light: 1, shadow: 2 });
      }
    }
    if (theme === "angel") {
      const halo = mask();
      ell(halo, cx, top - 3, 10, 2.6);
      const inner = mask();
      ell(inner, cx, top - 3, 8, 1.3);
      sub(halo, inner);
      render(halo, tones("#f2d34b"), { light: 1, shadow: 1 });
    }
    if (theme === "ninja") {
      const c = tones("#25222b");
      const hood = mask();
      ell(hood, cx, 18, 12, 11.5);
      const eyes = mask();
      rect(eyes, cx - 9, 13, cx + 9, 21);
      sub(hood, eyes);
      sub(hood, beakM);
      render(hood, c, { light: 1, shadow: 3 });
      line(12, cx - 11, cx + 11, "#c8373f");
      line(13, cx - 11, cx + 11, "#c8373f");
      const tail = mask();
      tri(tail, cx + 11, 12, cx + 18, 10, cx + 16, 17);
      render(tail, tones("#c8373f"), { light: 0, shadow: 1 });
    }
    if (theme === "viking") {
      const st = tones("#b3bcc9");
      const helm = mask();
      ell(helm, cx, top + 2, 11, 7.5);
      const below = mask();
      rect(below, 0, top + 3, 47, 47);
      sub(helm, below);
      render(helm, st, { light: 2, shadow: 3 });
      line(top + 2, cx - 10, cx + 10, st.o);
      for (const [x0, x1, tip] of [
        [cx - 13, cx - 9, cx - 16],
        [cx + 9, cx + 13, cx + 16],
      ]) {
        const m = mask();
        tri(m, x0, top + 2, x1, top + 1, tip, top - 7);
        render(m, tones("#f1e6c8"), { light: 1, shadow: 2 });
      }
    }
    if (theme === "cowboy") {
      const c = tones(pick(["#8a6f4e", "#5a4636", "#d9a55a"]));
      const brim = mask();
      ell(brim, cx, top + 3, 16, 3);
      const crown = mask();
      ell(crown, cx, top - 1, 9, 6.5);
      const below = mask();
      rect(below, 0, top + 3, 47, 47);
      sub(crown, below);
      render(brim, c, { light: 1, shadow: 2 });
      render(crown, c, { light: 2, shadow: 3 });
      line(top - 4, cx - 3, cx + 3, c.d);
      line(top + 2, cx - 8, cx + 8, mix(c.b, INK, 0.5));
    }
    if (theme === "party") {
      const c = tones(pick(["#ff5c8a", "#5fa8ff", "#7ddc6a", "#c86bd9"]));
      const hat = mask();
      tri(hat, cx - 7, top + 3, cx + 7, top + 3, cx, top - 6);
      render(hat, c, { light: 2, shadow: 3 });
      for (let y = top - 6; y < top + 3; y += 3)
        line(
          y,
          cx - Math.floor((y - (top - 6)) / 2),
          cx + Math.floor((y - (top - 6)) / 2),
          y % 2 ? c.l : "#ffffff"
        );
      put(cx, top - 6, "#f2d34b");
      put(cx - 1, top - 6, "#f2d34b");
      put(cx, top - 7, "#f2d34b");
    }
    if (theme === "detective") {
      const c = tones("#5a4636");
      const brim = mask();
      ell(brim, cx, top + 3, 15, 2.5);
      const crown = mask();
      ell(crown, cx, top - 1, 10, 5.5);
      const below = mask();
      rect(below, 0, top + 3, 47, 47);
      sub(crown, below);
      render(brim, c, { light: 1, shadow: 2 });
      render(crown, c, { light: 2, shadow: 3 });
      line(top + 1, cx - 9, cx + 9, mix(c.b, INK, 0.5));
    }
    if (theme === "scuba") {
      const c = tones("#2b2d42");
      const m = mask();
      ell(m, cx, ey, 12, 5);
      const glass = mask();
      ell(glass, cx, ey, 10.5, 3.6);
      sub(m, glass);
      render(m, c, { light: 0, shadow: 1 });
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) if (glass[y][x]) put(x, y, mix(get(x, y) || bg0, "#8fd3ff", 0.4));
      const snork = mask();
      rect(snork, cx + 13, 4, cx + 15, 19);
      ell(snork, cx + 14, 4, 2, 2);
      render(snork, tones("#3cae6d"), { light: 0, shadow: 1 });
    }
    if (theme === "rockstar") {
      const m = mask();
      for (let i = -2; i <= 2; i++)
        tri(
          m,
          cx + i * 3.5 - 1.8,
          top + 3,
          cx + i * 3.5 + 1.8,
          top + 3,
          cx + i * 3.5 + i * 0.8,
          top - 5 - (2 - Math.abs(i))
        );
      render(m, tones(pick(["#e6399b", "#3bd47a", "#8b57d1", "#ff5c3a"])), { light: 1, shadow: 2 });
      for (const x of [eL, eR])
        for (let y = ey - 3; y <= ey + 2; y++) line(y, x - 4, x + 4, y === ey - 3 ? "#3a3a48" : "#1c1826");
      line(ey - 1, eL + 5, eR - 5, "#1c1826");
    }

    // ----- collections -----
    const tone = (c) => tones(c);
    const hatDome = (c, rx = 11, ry = 8, cy = top + 1, cut = top + 3) => {
      const m = mask();
      ell(m, cx, cy, rx, ry);
      const below = mask();
      rect(below, 0, cut, 47, 47);
      sub(m, below);
      render(m, c, { light: 2, shadow: 3 });
      return m;
    };
    const brimLine = (c, w = 15, y = top + 3) => {
      const m = mask();
      ell(m, cx, y, w, 2.5);
      render(m, c, { light: 1, shadow: 2 });
    };
    const chestMark = (fn) => {
      for (let y = 32; y < 48; y++)
        for (let x = 0; x < W; x++)
          if (bodyM[y][x] && !edge8(bodyM, x, y)) {
            const c = fn(x, y);
            if (c) put(x, y, c);
          }
    };
    // Halloween
    if (theme === "pumpkin") {
      for (let x = cx - 12; x <= cx + 12; x += 4)
        for (let y = 31; y < 47; y++) if (get(x, y) === body.b) put(x, y, body.d);
      const stem = mask();
      rect(stem, cx - 1, top - 4, cx + 1, top + 1);
      render(stem, tone("#5a8a3a"), { light: 0, shadow: 1 });
      chestMark((x, y) =>
        (y === 38 && Math.abs(x - cx) < 6 && (x - cx) % 3 !== 0) || (y === 39 && Math.abs(x - cx) < 7)
          ? INK
          : y === 35 && (Math.abs(x - cx) === 4 || Math.abs(x - cx) === 3)
            ? INK
            : null
      );
    }
    if (theme === "ghost") {
      const sheet = mask();
      ell(sheet, cx, 18, 13, 12.5);
      rect(sheet, cx - 13, 18, cx + 13, 30);
      for (let i = 0; i < 5; i++) ell(sheet, cx - 10.4 + i * 5.2, 30, 2.6, 2.6);
      sub(sheet, beakM);
      render(sheet, tone("#f4f4f6"), { light: 2, shadow: 3 });
      for (const x of [eL, eR]) {
        put(x - 1, ey, INK);
        put(x, ey, INK);
        put(x - 1, ey + 1, INK);
        put(x, ey + 1, INK);
      }
    }
    if (theme === "mummy") {
      const wrap = mix(body.b, INK, 0.42),
        wrapL = mix(body.b, "#ffffff", 0.5);
      for (let y = 8; y < 47; y += 3) {
        const off = (y / 3) % 2 ? 1 : 0;
        for (let x = 0; x < W; x++)
          if (
            (get(x, y) === body.b || get(x, y) === body.l || get(x, y) === body.d) &&
            !beakM[y][x] &&
            Math.abs(y - ey) > 3
          ) {
            put(x, y, wrap);
            if (get(x, y + 1) === body.b && (x + off) % 6 === 0) put(x, y + 1, wrapL);
          }
      }
      for (let x = cx - 12; x <= cx + 12; x++) if (get(x, ey - 5) === body.b) put(x, ey - 5, wrap);
    }
    if (theme === "skeleton") {
      const ink2 = mix(INK, "#ffffff", 0.15);
      chestMark((x, y) => (y >= 33 && y <= 46 && Math.abs(x - cx) <= 1 ? ink2 : null));
      for (const ry of [34, 37, 40, 43])
        chestMark((x, y) =>
          y === ry && Math.abs(x - cx) >= 2 && Math.abs(x - cx) <= 10 - (ry - 34) / 3 ? ink2 : null
        );
      for (const x of [eL, eR]) {
        const s2 = mask();
        ell(s2, x, ey, 3.6, 3.8);
        render(s2, tone("#2b1f33"), { light: 0, shadow: 0, outline: false });
        put(x, ey, "#f4f4f6");
        put(x + 1, ey, "#f4f4f6");
      }
      put(cx, 27, INK);
      put(cx - 2, 27, INK);
      put(cx + 2, 27, INK);
    }
    if (theme === "witch") {
      const c = tone("#2b2430");
      const hat = mask();
      tri(hat, cx - 10, top + 3, cx + 10, top + 3, cx - 2, top - 6);
      brimLine(c, 15);
      render(hat, c, { light: 2, shadow: 4 });
      line(top + 1, cx - 7, cx + 7, "#7a3a8a");
    }
    if (theme === "monster") {
      const flat = mask();
      rect(flat, cx - 11, top, cx + 11, top + 4);
      render(flat, tone("#2b2430"), { light: 1, shadow: 2 });
      for (const x of [cx - 13, cx + 13]) {
        put(x, 22, "#8e97a6");
        put(x, 23, "#8e97a6");
        put(x + (x < cx ? 1 : -1), 22, "#5a6270");
      }
      for (let x = cx - 6; x <= cx - 2; x++) put(x, ey - 6, INK);
      put(cx - 4, ey - 7, INK);
      put(cx - 4, ey - 5, INK);
    }
    // Animals
    if (theme === "bee") {
      for (let y = 33; y < 47; y += 4)
        for (let x = 0; x < W; x++)
          if (get(x, y) === body.b || get(x, y) === body.l || get(x, y + 1) === body.b) {
            put(x, y, INK);
            if (get(x, y + 1) === body.b || get(x, y + 1) === body.l) put(x, y + 1, INK);
          }
      for (const [x0, tip] of [
        [cx - 4, cx - 7],
        [cx + 4, cx + 7],
      ]) {
        for (let i = 0; i < 6; i++) put(Math.round(x0 + ((tip - x0) * i) / 5), top + 1 - i, INK);
        put(tip, top - 5, INK);
        put(tip + (tip < cx ? -1 : 1), top - 6, INK);
      }
      for (const wx of [cx - 13, cx + 13]) {
        const w = mask();
        ell(w, wx, 34, 4, 3);
        render(w, { o: "#9fb3c8", d: "#dfe9f7", b: "#eef4fb", l: "#ffffff" }, { light: 1, shadow: 1 });
      }
    }
    if (theme === "ladybug") {
      chestMark((x, y) =>
        (x + 3 * y) % 11 === 0 && y > 33 && Math.abs(x - cx) < 12
          ? INK
          : Math.abs(x - cx) < 1 && y > 32
            ? INK
            : null
      );
      for (const [x0, tip] of [
        [cx - 4, cx - 7],
        [cx + 4, cx + 7],
      ]) {
        for (let i = 0; i < 6; i++) put(Math.round(x0 + ((tip - x0) * i) / 5), top + 1 - i, INK);
        put(tip, top - 5, INK);
      }
      const hd = mask();
      ell(hd, cx, 14, 12, 7);
      const below = mask();
      rect(below, 0, 13, 47, 47);
      sub(hd, below);
      render(hd, tone("#2b1f33"), { light: 1, shadow: 2 });
    }
    if (theme === "panda") {
      for (const x of [eL, eR]) {
        const p = mask();
        ell(p, x, ey, 5, 5.5);
        render(p, tone("#2b1f33"), { light: 0, shadow: 0, outline: false });
        const e = mask();
        ell(e, x, ey, 2.4, 2.6);
        paint(e, "#ffffff");
        put(x, ey, INK);
        put(x + 1, ey, INK);
        put(x, ey + 1, INK);
        put(x + 1, ey + 1, INK);
        put(x + 1, ey - 1, "#ffffff");
      }
      for (const wx of [cx - 9, cx + 9]) {
        const ear = mask();
        ell(ear, wx, top, 3.5, 3.5);
        render(ear, tone("#2b1f33"), { light: 1, shadow: 1 });
      }
    }
    if (theme === "dino") {
      const c = tone("#3a9a52");
      for (let i = -2; i <= 2; i++) {
        const m = mask();
        tri(m, cx + i * 4 - 2, top + 3, cx + i * 4 + 2, top + 3, cx + i * 4, top - 3 - (2 - Math.abs(i)));
        render(m, c, { light: 1, shadow: 2 });
      }
      chestMark((x, y) =>
        y > 35 && Math.abs(x - cx) < 6 && y % 2 === 0 ? mix(body.b, "#ffffff", 0.35) : null
      );
    }
    if (theme === "shark") {
      const fin = mask();
      tri(fin, cx - 5, top + 3, cx + 6, top + 3, cx + 1, top - 6);
      render(fin, tone("#5a86ad"), { light: 1, shadow: 3 });
      chestMark((x, y) => (y > 33 && Math.abs(x - cx) < 9 - (y - 33) / 4 ? "#f4f4f6" : null));
      for (let x = cx - 4; x <= cx + 4; x += 2) put(x, 28, "#ffffff");
    }
    if (theme === "frog") {
      for (const x of [eL, eR]) {
        const b = mask();
        ell(b, x, top + 1, 4, 4);
        render(b, body, { light: 1, shadow: 2 });
        const w = mask();
        ell(w, x, top + 1, 2.4, 2.6);
        paint(w, "#ffffff");
        put(x, top + 1, INK);
        put(x + 1, top + 1, INK);
        put(x, top + 2, INK);
        put(x + 1, top + 2, INK);
      }
      chestMark((x, y) => ((x * 7 + y * 3) % 13 === 0 ? body.d : null));
    }
    // Food
    if (theme === "avocado") {
      const pit = mask();
      ell(pit, cx, 40, 5.5, 5.5);
      render(pit, tone("#8a5535"), { light: 2, shadow: 3 });
      chestMark((x, y) =>
        Math.hypot(x - cx, y - 40) > 6.5 && Math.hypot(x - cx, y - 40) < 8.5
          ? mix(body.b, "#ffffff", 0.45)
          : null
      );
      hatDome(tone("#3a5a2a"), 12, 4.5, top + 2, top + 3);
    }
    if (theme === "sushi") {
      const band = mask();
      rect(band, cx - 14, 33, cx + 14, 39);
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) if (band[y][x] && bodyM[y][x]) grid[y][x] = "#1e2a24";
      line(36, cx - 12, cx + 12, "#2f4a3a");
      const fish = mask();
      ell(fish, cx, top + 1, 10, 4);
      const below = mask();
      rect(below, 0, top + 3, 47, 47);
      sub(fish, below);
      render(fish, tone("#ff8c5a"), { light: 2, shadow: 2 });
      for (let x = cx - 6; x <= cx + 6; x += 4) put(x, top, "#ffd2b8");
    }
    if (theme === "burger") {
      hatDome(tone("#e2a65a"), 12, 7, top + 1, top + 3);
      for (const [x, y] of [
        [cx - 6, top - 2],
        [cx, top - 4],
        [cx + 5, top - 1],
        [cx - 2, top - 1],
      ])
        put(x, y, "#fff2d0");
      const layers = mask();
      rect(layers, cx - 12, top + 3, cx + 12, top + 4);
      render(layers, tone("#3cae6d"), { light: 0, shadow: 0 });
      line(top + 5, cx - 11, cx + 11, "#e04a3a");
      line(top + 6, cx - 11, cx + 11, "#6b3a22");
    }
    if (theme === "pizza") {
      const sl = mask();
      tri(sl, cx - 11, top + 3, cx + 11, top + 3, cx, top - 6);
      render(sl, tone("#f2c65a"), { light: 1, shadow: 2 });
      line(top + 2, cx - 10, cx + 10, "#d9a14a");
      line(top + 3, cx - 11, cx + 11, "#c98a3a");
      for (const [x, y] of [
        [cx - 3, top - 4],
        [cx + 3, top - 2],
        [cx, top],
      ]) {
        put(x, y, "#c8373f");
        put(x + 1, y, "#c8373f");
        put(x, y + 1, "#c8373f");
        put(x + 1, y + 1, "#c8373f");
      }
    }
    if (theme === "donut") {
      const glaze = pick(["#ff9ecf", "#8a5535", "#f7e7c1"]);
      const ring = mask();
      ell(ring, cx, 32, 16, 5.5);
      const hole = mask();
      ell(hole, cx, 31.5, 11, 3);
      sub(ring, hole);
      render(ring, tone(glaze), { light: 1, shadow: 2 });
      for (let i = 0; i < 16; i++) {
        const x = ri(cx - 14, cx + 14),
          y = ri(28, 36);
        if (get(x, y) === glaze) {
          put(x, y, pick(["#3f70d8", "#f2d34b", "#3cae6d", "#ffffff", "#e63946"]));
        }
      }
    }
    if (theme === "icecream") {
      const cone = mask();
      tri(cone, cx - 6, top - 3, cx + 6, top - 3, cx, top + 3);
      render(cone, tone("#e2a65a"), { light: 1, shadow: 2 });
      for (let y = top - 5; y < top + 2; y++)
        for (let x = cx - 6; x <= cx + 6; x++)
          if (get(x, y) === "#e2a65a" && (x + y) % 3 === 0) put(x, y, "#c98a3a");
      const scoop = mask();
      ell(scoop, cx, top - 3, 6.5, 3.7);
      render(scoop, tone(pick(["#ff9ecf", "#f7e7c1", "#8a5535", "#b8e986"])), { light: 2, shadow: 3 });
      put(cx, top - 7, "#c8373f");
      put(cx + 1, top - 7, "#c8373f");
      put(cx, top - 7, "#c8373f");
    }
    // Weather
    if (theme === "cloud") {
      const cl = mask();
      ell(cl, cx - 6, top, 6, 4.5);
      ell(cl, cx + 5, top - 1, 7, 5.5);
      ell(cl, cx, top + 1, 9, 4);
      const below = mask();
      rect(below, 0, top + 3, 47, 47);
      sub(cl, below);
      render(cl, tone("#f8f8fb"), { light: 2, shadow: 2 });
    }
    if (theme === "rain") {
      const um = mask();
      ell(um, cx, top + 3, 15, 9);
      const below = mask();
      rect(below, 0, top + 3, 47, 47);
      sub(um, below);
      render(um, tone(pick(["#3f70d8", "#c8373f", "#f2d34b"])), { light: 2, shadow: 3 });
      for (let x = cx - 10; x <= cx + 10; x += 5)
        for (let y = top + 3; y > top - 5; y--)
          if (get(x, y) && !bodyM[y][x] && y > top - 5 && get(x, y) !== bg0)
            put(x, y, mix(get(x, y), INK, 0.35));
      put(cx, top + 3, "#5a4636");
      put(cx, top + 4, "#5a4636");
      for (const [x, y] of [
        [4, 30],
        [8, 20],
        [40, 26],
        [44, 16],
        [2, 14],
        [42, 36],
      ]) {
        put(x, y, "#8fb3ff");
        put(x, y + 1, "#8fb3ff");
      }
    }
    if (theme === "sun") {
      const c = tone("#ffcf40");
      for (let a = 0; a < 12; a++) {
        const ang = (a * Math.PI) / 6;
        const x0 = cx + Math.cos(ang) * 13,
          y0 = 18 + Math.sin(ang) * 13;
        const m = mask();
        tri(
          m,
          x0 - Math.sin(ang) * 2,
          y0 + Math.cos(ang) * 2,
          x0 + Math.sin(ang) * 2,
          y0 - Math.cos(ang) * 2,
          cx + Math.cos(ang) * 19,
          18 + Math.sin(ang) * 19
        );
        for (let y = 0; y < H; y++)
          for (let x = 0; x < W; x++)
            if (m[y][x] && (get(x, y) === backdrop[y][x] || get(x, y) === "#ffffff"))
              put(x, y, y > 18 + Math.sin(ang) * 13 && x > cx ? c.d : c.b);
      }
    }
    if (theme === "lightning") {
      const bolt = mask();
      tri(bolt, cx + 2, top - 7, cx + 9, top - 7, cx + 1, top - 3);
      tri(bolt, cx - 1, top - 5, cx + 6, top - 5, cx - 3, top + 6);
      const front = mask();
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++)
          front[y][x] =
            bolt[y][x] && (get(x, y) === backdrop[y][x] || get(x, y) === "#ffffff" || y < top + 3);
      render(front, tone("#ffe15a"), { light: 1, shadow: 2 });
      for (const [x, y] of [
        [cx - 12, 14],
        [cx + 14, 26],
        [cx - 14, 30],
      ]) {
        put(x, y, "#ffe15a");
        put(x, y + 1, "#ffe15a");
        put(x - 1, y + 2, "#ffe15a");
      }
    }
    if (theme === "snow") {
      const sc = tone(pick(["#c8373f", "#3f70d8", "#3cae6d"]));
      const scarf = mask();
      ell(scarf, cx, 31, 11, 3.2);
      rect(scarf, cx + 3, 31, cx + 6, 42);
      render(scarf, sc, { light: 1, shadow: 2 });
      for (let y = 34; y < 42; y += 2) put(cx + 4, y, sc.d);
      for (const [x, y] of [
        [4, 12],
        [10, 6],
        [38, 8],
        [44, 20],
        [6, 26],
        [42, 30],
        [24, 2],
      ]) {
        put(x, y, "#ffffff");
        put(x - 1, y, "#dfe9f7");
        put(x + 1, y, "#dfe9f7");
        put(x, y - 1, "#dfe9f7");
        put(x, y + 1, "#dfe9f7");
      }
    }
    if (theme === "rainbow") {
      const cols = ["#e63946", "#f7a35c", "#f2d34b", "#3cae6d", "#3f70d8", "#8b57d1"];
      for (let i = 0; i < cols.length; i++) {
        const m = mask();
        ell(m, cx, top + 3, 16 - i * 1.6, 12 - i * 1.6);
        const inner = mask();
        ell(inner, cx, top + 3, 16 - (i + 1) * 1.6, 12 - (i + 1) * 1.6);
        sub(m, inner);
        const below = mask();
        rect(below, 0, top + 3, 47, 47);
        sub(m, below);
        for (let y = 0; y < H; y++)
          for (let x = 0; x < W; x++)
            if (m[y][x] && (get(x, y) === backdrop[y][x] || get(x, y) === "#ffffff")) put(x, y, cols[i]);
      }
    }
    // Jobs
    if (theme === "firefighter") {
      const c = tone("#c8373f");
      hatDome(c, 11, 7.5, top + 1, top + 3);
      brimLine(c, 14, top + 3);
      const badge = mask();
      rect(badge, cx - 2, top - 3, cx + 2, top);
      render(badge, tone("#f2d34b"), { light: 0, shadow: 0 });
    }
    if (theme === "police") {
      const c = tone("#2e4a8a");
      hatDome(c, 10, 6, top + 1, top + 3);
      const peak = mask();
      rect(peak, cx - 10, top + 3, cx + 10, top + 4);
      render(peak, tone("#1c1826"), { light: 0, shadow: 0 });
      put(cx, top - 1, "#f2d34b");
      put(cx - 1, top, "#f2d34b");
      put(cx + 1, top, "#f2d34b");
      put(cx, top + 1, "#f2d34b");
    }
    if (theme === "doctor") {
      const band = mask();
      rect(band, cx - 11, top + 1, cx + 11, top + 3);
      render(band, tone("#f4f4f6"), { light: 0, shadow: 1 });
      const mirror = mask();
      ell(mirror, cx, top + 1, 3, 3);
      render(mirror, tone("#c7ccd6"), { light: 1, shadow: 1 });
      put(cx, top + 1, "#ffffff");
      for (let x = cx - 11; x <= cx + 11; x++)
        for (let y = 22; y <= 28; y++)
          if (get(x, y) === beak.b || get(x, y) === beak.d || get(x, y) === beak.l || get(x, y) === beak.o)
            put(x, y, "#9fd8d0");
      line(24, cx - 8, cx - 6, "#9fd8d0");
      line(24, cx + 6, cx + 8, "#9fd8d0");
    }
    if (theme === "builder") {
      const c = tone("#f2c94c");
      hatDome(c, 12, 7, top + 1, top + 3);
      brimLine(c, 15, top + 3);
      line(top - 2, cx - 4, cx + 4, c.l);
    }
    if (theme === "lifeguard") {
      const c = tone("#c8373f");
      hatDome(c, 10, 6, top + 1, top + 3);
      const peak = mask();
      rect(peak, cx - 10, top + 3, cx + 10, top + 4);
      render(peak, c, { light: 0, shadow: 0 });
      put(cx - 1, top, "#ffffff");
      put(cx, top - 1, "#ffffff");
      put(cx + 1, top, "#ffffff");
      put(cx, top + 1, "#ffffff");
      put(cx, top, "#ffffff");
      for (let x = cx - 8; x <= cx + 8; x += 2) put(x, 31 + Math.round(2 - Math.abs(x - cx) / 4), "#2b1f33");
      put(cx, 34, "#c7ccd6");
      put(cx + 1, 34, "#c7ccd6");
    }
    if (theme === "farmer") {
      const c = tone("#e2b96a");
      brimLine(c, 17, top + 3);
      hatDome(c, 9, 6, top + 1, top + 3);
      line(top + 2, cx - 8, cx + 8, "#c8373f");
    }
    // Sports
    if (theme === "baseball") {
      const c = tone(pick(["#2e4a8a", "#c8373f", "#2b1f33"]));
      hatDome(c, 11, 8, top + 1, top + 3);
      const peak = mask();
      rect(peak, cx - 2, top + 3, cx + 14, top + 4);
      render(peak, c, { light: 0, shadow: 1 });
      put(cx, top - 3, c.l);
    }
    if (theme === "football") {
      const c = tone(pick(["#2e4a8a", "#c8373f", "#3cae6d"]));
      const helm = mask();
      ell(helm, cx, 17, 13, 12);
      const open = mask();
      rect(open, cx - 9, 14, cx + 9, 26);
      sub(helm, open);
      const below = mask();
      rect(below, 0, 27, 47, 47);
      sub(helm, below);
      render(helm, c, { light: 2, shadow: 4 });
      for (const y of [19, 22]) line(y, cx - 9, cx + 9, "#c7ccd6");
      vline(cx - 9, 19, 22, "#c7ccd6");
      vline(cx + 9, 19, 22, "#c7ccd6");
    }
    if (theme === "boxer") {
      const c = tone("#c8373f");
      const band = mask();
      ell(band, cx, 18, 12.5, 12);
      const inner = mask();
      ell(inner, cx, 18, 10.5, 10);
      sub(band, inner);
      const open = mask();
      rect(open, cx - 12, 13, cx + 12, 22);
      sub(band, open);
      render(band, c, { light: 1, shadow: 2 });
      for (const wx of [cx - 15, cx + 15]) {
        const g = mask();
        ell(g, wx, 40, 5.5, 5.5);
        render(g, c, { light: 2, shadow: 3 });
      }
    }
    if (theme === "referee") {
      for (let x = cx - 13; x <= cx + 13; x += 4)
        for (let y = 31; y < 47; y++) if (bodyM[y][x] && !edge8(bodyM, x, y)) put(x, y, INK);
      for (let x = cx - 13; x <= cx + 13; x++)
        for (let y = 31; y < 47; y++)
          if (bodyM[y][x] && !edge8(bodyM, x, y) && get(x, y) !== INK) put(x, y, "#f4f4f6");
      const c = tone("#2b1f33");
      hatDome(c, 10, 6, top + 1, top + 3);
      const peak = mask();
      rect(peak, cx - 10, top + 3, cx + 10, top + 4);
      render(peak, c, { light: 0, shadow: 0 });
      put(cx, 33, "#c7ccd6");
      put(cx + 1, 33, "#c7ccd6");
      put(cx, 34, "#c7ccd6");
    }
    if (theme === "tennis") {
      const band = mask();
      rect(band, cx - 11, top + 1, cx + 11, top + 3);
      render(band, tone(pick(["#3cae6d", "#c8373f", "#3f70d8"])), { light: 0, shadow: 1 });
      const ball = mask();
      ell(ball, cx + 14, 34, 3.5, 3.5);
      render(ball, tone("#d8f05a"), { light: 1, shadow: 1 });
      put(cx + 13, 33, "#ffffff");
      put(cx + 15, 35, "#ffffff");
    }
    if (theme === "racer") {
      const c = tone(pick(["#c8373f", "#3f70d8", "#f2d34b"]));
      const helm = mask();
      ell(helm, cx, 18, 13, 12.5);
      const visor = mask();
      rect(visor, cx - 10, 13, cx + 10, 21);
      sub(helm, visor);
      const below = mask();
      rect(below, 0, 27, 47, 47);
      sub(helm, below);
      render(helm, c, { light: 2, shadow: 4 });
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++)
          if (visor[y][x] && headM[y][x]) put(x, y, mix(get(x, y), "#2b2d42", 0.55));
    }
    // Heroes and others
    if (theme === "hero") {
      const c = tone(pick(["#c8373f", "#3f70d8", "#2b1f33"]));
      const m = mask();
      ell(m, cx, ey, 12, 5);
      const eyes = mask();
      ell(eyes, eL, ey, 3, 2.6);
      ell(eyes, eR, ey, 3, 2.6);
      sub(m, eyes);
      render(m, c, { light: 0, shadow: 1 });
      for (let x = 0; x < W; x++)
        for (let y = 30; y < 44; y++)
          if (bodyM[y][x] && !edge8(bodyM, x, y) && Math.abs(x - cx) < 5 - Math.abs(y - 37) / 2)
            put(x, y, "#f2d34b");
    }
    if (theme === "villain") {
      const c = tone("#2b1f33");
      const m = mask();
      ell(m, cx, ey, 12, 5);
      const eyes = mask();
      ell(eyes, eL, ey, 3, 2.6);
      ell(eyes, eR, ey, 3, 2.6);
      sub(m, eyes);
      render(m, c, { light: 0, shadow: 1 });
      const cape = mask();
      tri(cape, cx - 20, 47, cx - 4, 30, cx - 22, 30);
      tri(cape, cx + 20, 47, cx + 4, 30, cx + 22, 30);
      render(cape, tone("#7a1c2e"), { light: 0, shadow: 3 });
    }
    if (theme === "robot") {
      line(21, cx - 9, cx + 9, body.o);
      put(cx, top - 3, "#8e97a6");
      put(cx, top - 2, "#8e97a6");
      put(cx, top - 4, "#d84a4a");
      for (const x of [eL, eR]) {
        const slot = mask();
        rect(slot, x - 3, ey - 1, x + 3, ey + 2);
        render(slot, tone("#3a3f4a"), { light: 0, shadow: 0 });
        line(ey, x - 2, x + 2, "#3bd47a");
        line(ey + 1, x - 2, x + 2, mix("#3bd47a", INK, 0.3));
      }
    }
    if (theme === "alien") {
      for (const [x0, tip] of [
        [cx - 4, cx - 8],
        [cx + 4, cx + 8],
      ]) {
        for (let i = 0; i < 6; i++) put(Math.round(x0 + ((tip - x0) * i) / 5), top + 1 - i, body.o);
        const b = mask();
        ell(b, tip, top - 6, 1.6, 1.6);
        paint(b, "#3bd47a");
      }
      for (const x of [eL, eR]) {
        const e = mask();
        ell(e, x, ey, 3.8, 4.2);
        render(e, tone("#141018"), { light: 0, shadow: 0, outline: false });
        put(x - 1, ey - 2, "#ffffff");
      }
    }
    if (theme === "dj") {
      const c = tone("#3a3a44");
      const band = mask();
      ell(band, cx, 14, 13, 10);
      const inner = mask();
      ell(inner, cx, 14, 11, 8.5);
      sub(band, inner);
      const below = mask();
      rect(below, 0, 14, 47, 47);
      sub(band, below);
      render(band, c, { light: 0, shadow: 0 });
      const cup = mask();
      ell(cup, cx - 12.5, 18, 2.6, 3.6);
      ell(cup, cx + 12.5, 18, 2.6, 3.6);
      render(cup, c, { light: 1, shadow: 1 });
      for (const x of [eL, eR])
        for (let y = ey - 3; y <= ey + 2; y++) line(y, x - 4, x + 4, y === ey - 3 ? "#3a3a48" : "#1c1826");
      line(ey - 1, eL + 5, eR - 5, "#1c1826");
    }
    if (theme === "surfer") {
      const cols = ["#ff5c8a", "#f2d34b", "#ff8c5a", "#c86bd9", "#3cae6d"];
      for (let x = cx - 10; x <= cx + 10; x += 2) {
        const y = 31 + Math.round(2 - Math.abs(x - cx) / 4);
        put(x, y, cols[(x + 10) % cols.length]);
        put(x, y + 1, cols[(x + 12) % cols.length]);
      }
      for (const x of [eL, eR])
        for (let y = ey - 3; y <= ey + 2; y++) line(y, x - 4, x + 4, y === ey - 3 ? "#5a5a70" : "#2e5c9a");
      line(ey - 1, eL + 5, eR - 5, "#2e5c9a");
    }

    // The figure sits behind a low ripple in the foreground.
    for (let y = waterY; y < H; y++) water(y);
    for (let x = 0; x < W; x++) {
      const y = waterY + Math.round(Math.sin(x * 0.53));
      put(x, y, scene.colors[2]);
      if (x % 9 < 5) put(x, y + 1, scene.colors[3]);
    }
    return pixels(grid, backdrop);
  }
  // ---------- houses (offline, 48x48) ----------
  function houseAvatar(r, scene) {
    const W = 48,
      H = 48;
    const pick = (a) => a[Math.floor(r() * a.length)];
    const chance = (p) => r() < p;
    const ri = (a, b) => a + Math.floor(r() * (b - a + 1));
    const hex2 = (h) => [
      parseInt(h.slice(1, 3), 16),
      parseInt(h.slice(3, 5), 16),
      parseInt(h.slice(5, 7), 16),
    ];
    const toHex = (v) =>
      "#" +
      v
        .map((n) =>
          Math.max(0, Math.min(255, Math.round(n)))
            .toString(16)
            .padStart(2, "0")
        )
        .join("");
    const mix = (a, b, t) => {
      const A = hex2(a),
        B = hex2(b);
      return toHex(A.map((v, i) => v + (B[i] - v) * t));
    };
    const INK = "#2b1f33";
    const tones = (c, k = 1) => ({
      o: mix(c, INK, 0.62),
      d: mix(c, INK, 0.28 * k),
      b: c,
      l: mix(c, "#ffffff", 0.3 * k),
    });
    const grid = Array.from({ length: H }, () => Array(W).fill(null));
    const inb = (x, y) => x >= 0 && x < W && y >= 0 && y < H;
    const get = (x, y) => (inb(x, y) ? grid[y][x] : null);
    const put = (x, y, c) => {
      if (inb(x, y) && c) grid[y][x] = c;
    };
    const mask = () => Array.from({ length: H }, () => Array(W).fill(false));
    const has = (m, x, y) => inb(x, y) && m[y][x];
    const ell = (m, cx, cy, rx, ry) => {
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const dx = (x + 0.5 - cx) / rx,
            dy = (y + 0.5 - cy) / ry;
          if (dx * dx + dy * dy <= 1) m[y][x] = true;
        }
    };
    const rect = (m, x0, y0, x1, y1) => {
      for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y++)
        for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) m[y][x] = true;
    };
    const tri = (m, x0, y0, x1, y1, x2, y2) => {
      const A = (ax, ay, bx, by, cx, cy) => (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const px = x + 0.5,
            py = y + 0.5;
          const a = A(x0, y0, x1, y1, px, py),
            b = A(x1, y1, x2, y2, px, py),
            c = A(x2, y2, x0, y0, px, py);
          if ((a >= 0 && b >= 0 && c >= 0) || (a <= 0 && b <= 0 && c <= 0)) m[y][x] = true;
        }
    };
    const sub = (m, s) => {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (s[y][x]) m[y][x] = false;
    };
    const add = (m, s) => {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (s[y][x]) m[y][x] = true;
    };
    const copy = (m) => m.map((rw) => rw.slice());
    const shift = (m, dx, dy) => {
      const o = mask();
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) if (m[y][x] && inb(x + dx, y + dy)) o[y + dy][x + dx] = true;
      return o;
    };
    const edge8 = (m, x, y) =>
      has(m, x, y) &&
      [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].some(([dx, dy]) => !has(m, x + dx, y + dy));
    function render(m, t, o = {}) {
      const { light = 2, shadow = 3, outline = true } = o;
      const L = light
        ? (() => {
            const c = copy(m);
            sub(c, shift(m, light, light));
            return c;
          })()
        : null;
      const D = shadow
        ? (() => {
            const c = copy(m);
            sub(c, shift(m, -shadow, -shadow));
            return c;
          })()
        : null;
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          if (!m[y][x]) continue;
          let c = t.b;
          if (D && D[y][x]) c = t.d;
          if (L && L[y][x] && !(D && D[y][x])) c = t.l;
          if (outline && edge8(m, x, y)) c = t.o;
          grid[y][x] = c;
        }
    }
    const paint = (m, c) => {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[y][x]) grid[y][x] = c;
    };
    const line = (y, x0, x1, c) => {
      for (let x = x0; x <= x1; x++) put(x, y, c);
    };
    const vline = (x, y0, y1, c) => {
      for (let y = y0; y <= y1; y++) put(x, y, c);
    };

    // ----- style, palette, time of day -----
    const style = pick([
      "cottage",
      "cabin",
      "townhouse",
      "barn",
      "lighthouse",
      "windmill",
      "chalet",
      "tower",
      "tent",
      "treehouse",
      "shop",
      "church",
      "castle",
      "farmhouse",
      "beachhut",
    ]);
    const night = chance(0.25);
    let season = pick(["spring", "summer", "autumn", "winter"]);
    if (style === "beachhut") season = pick(["spring", "summer"]);
    const wallCols = [
      "#f4e7c8",
      "#f9d9b4",
      "#e9c7a3",
      "#d7e7f3",
      "#f5c9c9",
      "#e8e2f6",
      "#d9ead0",
      "#f0f0ee",
      "#c9d8e6",
      "#e0c7a0",
    ];
    const wood = ["#a86f4c", "#8a5535", "#c98c66", "#6f4a30"];
    const roofCols = [
      "#c8373f",
      "#5a86ad",
      "#3a6f4a",
      "#8a5535",
      "#4a4a5c",
      "#d9773a",
      "#7a4fb3",
      "#b0463e",
      "#2f4f6a",
      "#c9a24a",
    ];
    const stone = ["#b3bcc9", "#9aa3b1", "#c7ccd6"];
    const wallBase = ["cabin", "barn", "chalet", "treehouse"].includes(style)
      ? pick(wood)
      : ["tower", "castle", "lighthouse", "church"].includes(style)
        ? pick(stone)
        : style === "tent"
          ? pick(["#c8373f", "#3f70d8", "#3cae6d", "#e3a53c", "#8c5fd8"])
          : pick(wallCols);
    const wall = tones(wallBase, 0.8);
    const roofBase = style === "barn" ? pick(["#4a4a5c", "#8a5535", "#c8373f"]) : pick(roofCols);
    const roof = tones(roofBase);
    const trim = tones(pick(["#f4f4f6", "#2b2430", "#5a3a29", "#3a6f4a", "#c8373f"]));
    const doorBase = pick(["#8a5535", "#c8373f", "#2e4a8a", "#3a6f4a", "#e3a53c", "#5a3a29", "#2b2430"]);
    const door = tones(doorBase);
    const glass = night ? tones("#ffd27a") : tones("#9fd3ee");

    const sk0 = scene.colors[1];
    vista(grid, scene, mix, "house", night);
    const groundY = 40;
    const grassBase =
      season === "winter"
        ? "#d6e9f3"
        : season === "autumn"
          ? "#dc924a"
          : style === "beachhut"
            ? "#f3c983"
            : pick(["#689a69", "#629785", "#6e9b66"]);
    const grass = tones(night ? mix(grassBase, scene.colors[0], 0.45) : grassBase, 0.76);
    for (let y = groundY; y < H; y++) {
      line(y, 0, W - 1, y === groundY ? grass.l : grass.b);
      for (let x = 0; x < W; x++) if (y > groundY + 1 && (x * 3 + y * 5) % 13 === 0) put(x, y, grass.d);
    }
    if (style === "beachhut" || style === "lighthouse") {
      for (let y = groundY + 4; y < H; y++) line(y, 0, W - 1, scene.colors[2]);
      for (let x = 0; x < W; x++) if (x % 7 < 5) put(x, groundY + 4 + (x % 2), scene.colors[3]);
    }
    const backdrop = grid.map((row) => row.slice());

    // ----- building -----
    const cx = 24;
    const bodyM = mask(),
      roofM = mask();
    let wallTop = 22,
      wallBot = groundY,
      x0 = 12,
      x1 = 35;
    if (style === "cottage" || style === "farmhouse" || style === "shop") {
      x0 = style === "shop" ? 10 : 12;
      x1 = 47 - x0;
      wallTop = style === "farmhouse" ? 20 : 23;
      rect(bodyM, x0, wallTop, x1, wallBot);
      tri(roofM, x0 - 3, wallTop + 1, x1 + 3, wallTop + 1, cx, wallTop - 11);
    }
    if (style === "cabin") {
      x0 = 11;
      x1 = 36;
      wallTop = 24;
      rect(bodyM, x0, wallTop, x1, wallBot);
      tri(roofM, x0 - 3, wallTop + 1, x1 + 3, wallTop + 1, cx, wallTop - 9);
    }
    if (style === "townhouse") {
      x0 = 14;
      x1 = 33;
      wallTop = 12;
      rect(bodyM, x0, wallTop, x1, wallBot);
      rect(roofM, x0 - 1, wallTop - 3, x1 + 1, wallTop);
    }
    if (style === "barn") {
      x0 = 10;
      x1 = 37;
      wallTop = 24;
      rect(bodyM, x0, wallTop, x1, wallBot);
      // gambrel: steep lower slopes, shallow upper slopes
      const P = [
        [x0 - 2, wallTop + 1],
        [x0 - 2, wallTop - 2],
        [x0 + 5, wallTop - 10],
        [cx, wallTop - 14],
        [x1 - 5, wallTop - 10],
        [x1 + 2, wallTop - 2],
        [x1 + 2, wallTop + 1],
      ];
      for (let i = 1; i < P.length - 1; i++)
        tri(roofM, P[0][0], P[0][1], P[i][0], P[i][1], P[i + 1][0], P[i + 1][1]);
      tri(roofM, P[0][0], P[0][1], P[P.length - 1][0], P[P.length - 1][1], cx, wallTop - 14);
      rect(bodyM, x0 + 6, wallTop - 9, x1 - 6, wallTop);
    }
    if (style === "lighthouse") {
      x0 = 18;
      x1 = 29;
      wallTop = 10;
      tri(bodyM, x0 - 4, wallBot, x1 + 4, wallBot, cx, wallTop - 22);
      const cut = mask();
      rect(cut, 0, 0, W - 1, wallTop - 1);
      sub(bodyM, cut);
      rect(bodyM, x0 - 1, wallTop - 1, x1 + 1, wallTop + 1);
      tri(roofM, x0 - 2, wallTop - 5, x1 + 2, wallTop - 5, cx, wallTop - 10);
    }
    if (style === "windmill") {
      x0 = 17;
      x1 = 30;
      wallTop = 18;
      tri(bodyM, x0 - 3, wallBot, x1 + 3, wallBot, cx, wallTop - 16);
      const cut = mask();
      rect(cut, 0, 0, W - 1, wallTop - 1);
      sub(bodyM, cut);
      ell(roofM, cx, wallTop - 1, 8.5, 5);
      const rc = mask();
      rect(rc, 0, wallTop, W - 1, H - 1);
      sub(roofM, rc);
    }
    if (style === "chalet") {
      x0 = 10;
      x1 = 37;
      wallTop = 24;
      rect(bodyM, x0, wallTop, x1, wallBot);
      tri(roofM, x0 - 4, wallTop + 2, x1 + 4, wallTop + 2, cx, wallTop - 8);
    }
    if (style === "tower" || style === "castle") {
      x0 = style === "castle" ? 9 : 16;
      x1 = 47 - x0;
      wallTop = style === "castle" ? 18 : 10;
      rect(bodyM, x0, wallTop, x1, wallBot);
      for (let x = x0; x <= x1; x += 4) rect(roofM, x, wallTop - 3, x + 1, wallTop);
      if (style === "castle") {
        rect(bodyM, x0 - 2, wallTop - 6, x0 + 5, wallBot);
        rect(bodyM, x1 - 5, wallTop - 6, x1 + 2, wallBot);
        for (const tx of [x0 - 2, x1 - 5])
          for (let x = tx; x <= tx + 7; x += 3) rect(roofM, x, wallTop - 9, x + 1, wallTop - 6);
      }
    }
    if (style === "tent") {
      x0 = 8;
      x1 = 39;
      wallTop = 40;
      tri(bodyM, x0, wallBot, x1, wallBot, cx, 16);
    }
    if (style === "treehouse") {
      x0 = 13;
      x1 = 34;
      wallTop = 16;
      rect(bodyM, x0, wallTop, x1, 29);
      tri(roofM, x0 - 3, wallTop + 1, x1 + 3, wallTop + 1, cx, wallTop - 9);
    }
    if (style === "church") {
      x0 = 12;
      x1 = 35;
      wallTop = 24;
      rect(bodyM, x0, wallTop, x1, wallBot);
      tri(roofM, x0 - 2, wallTop + 1, x1 + 2, wallTop + 1, cx, wallTop - 8);
      rect(bodyM, x0 + 1, 12, x0 + 8, wallTop);
      tri(roofM, x0, 12, x0 + 9, 12, x0 + 4.5, 4);
    }
    if (style === "beachhut") {
      x0 = 14;
      x1 = 33;
      wallTop = 22;
      rect(bodyM, x0, wallTop, x1, wallBot - 2);
      rect(roofM, x0 - 2, wallTop - 4, x1 + 2, wallTop);
    }

    if (style === "treehouse") {
      const canopy = mask();
      ell(canopy, cx, 19, 21, 11);
      ell(canopy, cx - 12, 24, 9, 7);
      ell(canopy, cx + 12, 24, 9, 7);
      render(canopy, tones(season === "autumn" ? "#d9773a" : season === "winter" ? "#6f4a30" : "#3a9a52"), {
        light: 2,
        shadow: 4,
      });
      if (season === "winter")
        for (let y = 0; y < H; y++)
          for (let x = 0; x < W; x++) if (canopy[y][x] && !canopy[y - 1]?.[x]) put(x, y, "#ffffff");
    }
    const wallT = style === "tent" ? tones(wallBase) : wall;
    render(bodyM, wallT, { light: 1, shadow: 3 });
    // wall texture
    if (["cabin", "chalet", "treehouse", "barn", "beachhut"].includes(style))
      for (let y = wallTop + 2; y < wallBot; y += 3)
        for (let x = x0 + 1; x < x1; x++)
          if (get(x, y) === wallT.b || get(x, y) === wallT.l) put(x, y, wallT.d);
    if (["tower", "castle", "lighthouse", "church"].includes(style))
      for (let y = wallTop + 2; y < wallBot; y += 3)
        for (let x = x0 + 1 + ((y / 3) % 2 ? 2 : 0); x < x1; x += 5)
          if (get(x, y) === wallT.b) put(x, y, wallT.d);
    if (style === "tent")
      for (let y = 17; y < wallBot; y += 1) {
        const c = mix(wallBase, "#ffffff", 0.35);
        for (let x = cx - Math.floor((y - 16) * 0.45); x <= cx + Math.floor((y - 16) * 0.45); x += 5)
          if (get(x, y) === wallT.b) put(x, y, c);
      }
    if (style === "lighthouse")
      for (let y = wallTop + 3; y < wallBot; y += 6)
        for (let x = 0; x < W; x++)
          for (let k = 0; k < 3; k++)
            if (bodyM[y + k] && bodyM[y + k][x] && !edge8(bodyM, x, y + k)) put(x, y + k, "#c8373f");
    // roof
    if (style !== "tent")
      render(roofM, style === "windmill" ? tones(pick(["#8a5535", "#c8373f", "#3a6f4a"])) : roof, {
        light: 2,
        shadow: 3,
      });
    if (["cottage", "cabin", "chalet", "farmhouse", "church", "treehouse", "shop", "barn"].includes(style))
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++)
          if (roofM[y][x] && !edge8(roofM, x, y) && (x + y) % 4 === 0) put(x, y, roof.d);
    if (style === "townhouse" || style === "beachhut") {
      line(wallTop - 4, x0 - 1, x1 + 1, roof.o);
      for (let x = x0; x < x1; x += 3) put(x, wallTop - 1, roof.l);
    }
    // chimney
    if (["cottage", "cabin", "chalet", "farmhouse", "townhouse", "shop"].includes(style) && chance(0.7)) {
      const ch = mask();
      rect(ch, cx + 6, wallTop - 11, cx + 9, wallTop - 3);
      rect(ch, cx + 5, wallTop - 12, cx + 10, wallTop - 11);
      render(ch, tones(pick(stone)), { light: 1, shadow: 1 });
      if (chance(0.7))
        for (let i = 0; i < 3; i++) {
          const sm = mask();
          ell(sm, cx + 8 + i * 1.5, wallTop - 15 - i * 3, 1.6 + i * 0.5, 1.4 + i * 0.4);
          for (let y = 0; y < H; y++)
            for (let x = 0; x < W; x++)
              if (sm[y][x] && get(x, y) === backdrop[y][x]) put(x, y, mix(sk0, "#ffffff", 0.6));
        }
    }
    if (style === "barn") {
      const loft = mask();
      rect(loft, cx - 3, wallTop - 8, cx + 3, wallTop - 2);
      render(loft, tones("#3a2a22"), { light: 0, shadow: 0 });
      for (let k = -3; k <= 3; k++) {
        put(cx + k, wallTop - 5 + Math.abs(k) - 3 + 3, "#5a3a29");
      }
      put(cx, wallTop - 5, "#f2d34b");
    }
    // windmill sails
    if (style === "windmill") {
      const hub = cx,
        hy = wallTop + 2,
        sailC = tones("#f4f4f6");
      for (let k = 0; k < 4; k++) {
        const ang = (k * Math.PI) / 2 + Math.PI / 5;
        const ux = Math.cos(ang),
          uy = Math.sin(ang),
          px = -uy,
          py = ux;
        const blade = mask();
        const P = (d, w) => [hub + ux * d + px * w, hy + uy * d + py * w];
        const [a, b, c, d] = [P(4, 0), P(15, 0), P(15, 3.5), P(6, 3.5)];
        tri(blade, a[0], a[1], b[0], b[1], c[0], c[1]);
        tri(blade, a[0], a[1], c[0], c[1], d[0], d[1]);
        for (let y = 0; y < H; y++)
          for (let x = 0; x < W; x++)
            if (blade[y][x] && (get(x, y) === backdrop[y][x] || roofM[y][x]))
              put(
                x,
                y,
                edge8(blade, x, y)
                  ? sailC.o
                  : Math.round((x - hub) * px + (y - hy) * py) % 2
                    ? sailC.d
                    : sailC.b
              );
        for (let dd = 0; dd <= 15; dd++) put(Math.round(hub + ux * dd), Math.round(hy + uy * dd), "#5a3a29");
      }
      const hubM = mask();
      ell(hubM, hub + 0.5, hy + 0.5, 1.8, 1.8);
      paint(hubM, INK);
    }
    // lighthouse lamp
    if (style === "lighthouse") {
      const room = mask();
      rect(room, x0 + 1, wallTop - 5, x1 - 1, wallTop - 2);
      paint(room, "#ffe15a");
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) if (room[y][x] && edge8(room, x, y)) put(x, y, INK);
      put(cx, wallTop - 4, "#ffffff");
      put(cx - 1, wallTop - 4, "#ffffff");
      line(wallTop - 1, x0 - 1, x1 + 1, INK);
      if (night) {
        for (let d = 3; d < 12; d++) {
          put(x0 - d, wallTop - 4 + Math.floor(d / 4), mix("#ffe15a", sk0, 0.35 + d * 0.04));
          put(x1 + d, wallTop - 4 + Math.floor(d / 4), mix("#ffe15a", sk0, 0.35 + d * 0.04));
        }
      }
    }
    // tower flag
    if (style === "tower" || style === "castle") {
      vline(cx, wallTop - 10, wallTop - 3, "#5a3a29");
      const fl = mask();
      tri(fl, cx + 1, wallTop - 10, cx + 7, wallTop - 8, cx + 1, wallTop - 6);
      render(fl, tones(pick(["#c8373f", "#3f70d8", "#f2d34b"])), { light: 0, shadow: 1 });
    }
    // church cross
    if (style === "church") {
      vline(x0 + 4, 1, 5, trim.b);
      line(3, x0 + 3, x0 + 5, trim.b);
    }
    // treehouse tree
    if (style === "treehouse") {
      const trunk = mask();
      rect(trunk, cx - 3, 29, cx + 2, groundY);
      render(trunk, tones("#6f4a30"), { light: 1, shadow: 2 });
      const lad = mask();
      rect(lad, cx - 8, 29, cx - 7, groundY);
      render(lad, tones("#a86f4c"), { light: 0, shadow: 0 });
      for (let y = 31; y < groundY; y += 3) line(y, cx - 8, cx - 7, "#5a3a29");
    }
    // door
    const doorX = style === "townhouse" ? cx + (chance(0.5) ? -5 : 5) : cx;
    const wallEnd = (() => {
      let e = wallBot;
      for (let y = wallTop; y < H; y++) if (has(bodyM, doorX, y)) e = y;
      return e;
    })();
    const doorTop = style === "tent" ? 30 : wallEnd - 9;
    let doorBot = wallBot;
    for (let y = doorTop; y < H; y++) if (has(bodyM, doorX, y)) doorBot = y; // the door ends exactly where the wall ends in its column
    const dm = mask();
    rect(dm, doorX - 2, doorTop + 2, doorX + 2, doorBot);
    ell(dm, doorX + 0.5, doorTop + 2, 2.4, 2.4);
    const below = mask();
    rect(below, 0, doorBot + 1, W - 1, H - 1);
    sub(dm, below);
    if (style === "barn") {
      const bd = mask();
      rect(bd, cx - 5, wallBot - 10, cx + 5, wallBot);
      render(bd, door, { light: 0, shadow: 1 });
      vline(cx, wallBot - 9, wallBot, door.o);
      for (let k = 0; k < 9; k++) {
        put(cx - 4 + Math.round(k * 0.4), wallBot - 9 + k, door.l);
        put(cx + 4 - Math.round(k * 0.4), wallBot - 9 + k, door.l);
      }
    } else if (style === "tent") {
      const flap = mask();
      tri(flap, cx - 5, wallBot, cx + 5, wallBot, cx, 26);
      render(flap, tones(mix(wallBase, INK, 0.55)), { light: 0, shadow: 0 });
    } else {
      render(dm, door, { light: 1, shadow: 2 });
      put(doorX + 1, doorTop + 6, "#f2d34b");
      if (chance(0.5)) {
        const step = mask();
        rect(step, doorX - 3, doorBot + 1, doorX + 3, doorBot + 1);
        paint(step, mix(grass.b, INK, 0.3));
      }
    }
    // windows
    const winW = 4,
      winH = 4;
    const fits = (wx, wy) => {
      for (let y = wy - 3; y <= wy + 4; y++)
        for (let x = wx - 3; x <= wx + 3; x++) {
          if (!has(bodyM, x, y) || edge8(bodyM, x, y) || has(dm, x, y) || (roofM[y] && roofM[y][x]))
            return false;
        }
      return true;
    };
    const winAt = (wx, wy, round = false, box = true) => {
      if (!round) {
        let ok = fits(wx, wy);
        for (let k = 1; k <= 5 && !ok; k++) {
          const dir = wx < cx ? 1 : -1;
          if (fits(wx + k * dir, wy)) {
            wx += k * dir;
            ok = true;
          }
        }
        if (!ok) return;
      }
      const m = mask();
      if (round) ell(m, wx + 0.5, wy + 0.5, 3, 3);
      else rect(m, wx - 3, wy - 3, wx + 3, wy + 3);
      paint(m, glass.b);
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) if (m[y][x] && edge8(m, x, y)) put(x, y, trim.b);
      if (!round) {
        line(wy, wx - 2, wx + 2, trim.b);
        vline(wx, wy - 2, wy + 2, trim.b);
        put(wx - 2, wy - 2, glass.l);
        put(wx - 1, wy - 2, glass.l);
        put(wx - 2, wy - 1, glass.l);
        put(wx + 2, wy + 2, glass.d);
        put(wx + 1, wy + 2, glass.d);
        line(wy + 4, wx - 4, wx + 4, trim.d);
      } else {
        put(wx - 1, wy - 1, glass.l);
        put(wx + 1, wy + 1, glass.d);
      }
      if (night) {
        put(wx - 1, wy - 1, "#fff2c0");
      }
      if (box && chance(0.45) && !round) {
        for (let x = wx - 3; x <= wx + 3; x += 2)
          put(x, wy + 5, pick(["#e63946", "#f2d34b", "#ff9ecf", "#8b57d1", "#ffffff"]));
        for (let x = wx - 3; x <= wx + 3; x++) if (get(x, wy + 6) !== null) put(x, wy + 6, "#3a9a52");
      }
    };
    const wins = [];
    if (["cottage", "cabin", "chalet", "farmhouse", "shop", "barn", "beachhut"].includes(style)) {
      const wy = wallTop + 8;
      wins.push([cx - 8, wy], [cx + 8, wy]);
    }
    if (style === "church") wins.push([cx + 8, wallTop + 8]);
    const gable = style === "farmhouse" || style === "chalet" ? [cx, wallTop - 3] : null;
    if (style === "townhouse") {
      for (const wy of [wallTop + 6, wallTop + 16]) wins.push([cx - 5, wy], [cx + 5, wy]);
      wins.push([doorX > cx ? cx - 5 : cx + 5, wallTop + 25]);
    }
    if (style === "tower") {
      for (let wy = wallTop + 5; wy < wallBot - 10; wy += 8) wins.push([cx, wy]);
    }
    if (style === "castle") {
      wins.push([x0 + 2, wallTop - 1], [x1 - 2, wallTop - 1], [cx - 8, wallTop + 6], [cx + 8, wallTop + 6]);
    }
    if (style === "lighthouse") {
      wins.push([cx, wallTop + 14]);
    }
    if (style === "windmill") {
      wins.push([cx, wallTop + 12]);
    }
    if (style === "treehouse") {
      wins.push([cx - 5, wallTop + 7], [cx + 6, wallTop + 7]);
    }
    for (const [wx, wy] of wins)
      winAt(
        wx,
        wy,
        style === "church" || style === "windmill" || style === "lighthouse",
        style !== "townhouse"
      );
    if (gable) {
      let ok = true;
      for (let y = gable[1] - 3; y <= gable[1] + 3; y++)
        for (let x = gable[0] - 3; x <= gable[0] + 3; x++)
          if (!has(roofM, x, y) || edge8(roofM, x, y)) ok = false;
      if (ok) winAt(gable[0], gable[1], true, false);
    }
    if (style === "shop") {
      const aw = mask();
      rect(aw, x0 + 1, wallTop + 3, x1 - 1, wallTop + 6);
      render(aw, tones(pick(["#c8373f", "#3f70d8", "#3cae6d"])), { light: 1, shadow: 1 });
      for (let x = x0 + 2; x < x1 - 1; x += 3) vline(x, wallTop + 4, wallTop + 6, "#f4f4f6");
      const sign = mask();
      rect(sign, cx - 6, wallTop - 1, cx + 6, wallTop + 2);
      render(sign, tones("#f4f4f6"), { light: 0, shadow: 1 });
      line((wallTop + 0.5) | 0, cx - 4, cx + 4, INK);
    }
    // fence first, then trees over it
    if (chance(0.4)) {
      const fc = tones("#f4f4f6");
      for (const [fx0, fx1] of [
        [0, x0 - 4],
        [x1 + 4, W - 1],
      ]) {
        line(groundY - 2, fx0, fx1, fc.b);
        line(groundY - 4, fx0, fx1, fc.b);
        for (let x = fx0; x <= fx1; x += 3) vline(x, groundY - 5, groundY - 1, fc.d);
      }
    }
    const decor = ri(2, 4);
    for (let i = 0; i < decor; i++) {
      const side = chance(0.5) ? ri(1, 7) : ri(40, 46),
        kind = pick(["tree", "bush", "flowers", "pine"]);
      if (kind === "tree") {
        const trunk = mask();
        rect(trunk, side - 1, groundY - 7, side, groundY);
        render(trunk, tones("#6f4a30"), { light: 0, shadow: 1 });
        if (season === "winter") {
          const bc = "#6f4a30";
          vline(side, groundY - 14, groundY - 7, bc);
          for (const [dx, dy, len, dir] of [
            [0, -9, 4, -1],
            [0, -11, 4, 1],
            [0, -13, 3, -1],
            [0, -12, 3, 1],
          ])
            for (let k = 1; k <= len; k++) put(side + dx + k * dir, groundY + dy - k, bc);
          put(side, groundY - 15, "#ffffff");
        } else {
          const lv = mask();
          ell(lv, side, groundY - 11, 5, 5.5);
          render(lv, tones(season === "autumn" ? "#d9773a" : "#3a9a52"), { light: 2, shadow: 3 });
        }
      }
      if (kind === "pine") {
        const c = tones(season === "winter" ? "#4a7a5a" : "#2f7a4a");
        for (let k = 0; k < 3; k++) {
          const m = mask();
          tri(
            m,
            side - 5 + k,
            groundY - 1 - k * 5,
            side + 5 - k,
            groundY - 1 - k * 5,
            side,
            groundY - 9 - k * 5
          );
          render(m, c, { light: 1, shadow: 2 });
        }
        if (season === "winter")
          for (let k = 0; k < 3; k++) line(groundY - 9 - k * 5, side - 1, side + 1, "#ffffff");
      }
      if (kind === "bush") {
        const m = mask();
        ell(m, side, groundY - 2, 4.5, 3);
        render(m, tones(season === "autumn" ? "#c98a3a" : "#4fbf6a"), { light: 1, shadow: 2 });
      }
      if (kind === "flowers")
        for (let k = -2; k <= 2; k += 2) {
          vline(side + k, groundY - 3, groundY - 1, "#3a9a52");
          put(side + k, groundY - 4, pick(["#e63946", "#f2d34b", "#ff9ecf", "#8b57d1", "#ffffff"]));
        }
    }
    if (chance(0.6)) {
      for (let y = groundY + 1; y < H; y++)
        for (let x = doorX - 2 - (y - groundY); x <= doorX + 2 + (y - groundY); x++)
          if ((x + y) % 2 === 0) put(x, y, mix(grass.b, "#c9a24a", 0.6));
    }
    if (season === "winter") {
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++)
          if (roofM[y][x] && !roofM[y - 1]?.[x] && get(x, y) !== null) {
            put(x, y, "#ffffff");
            put(x, y + 1, "#eef4fb");
          }
      for (let i = 0; i < 20; i++) put(ri(0, W - 1), ri(0, groundY - 1), "#ffffff");
    }
    if (season === "autumn" && !["beachhut", "lighthouse"].includes(style))
      for (let i = 0; i < 10; i++)
        put(ri(0, W - 1), ri(groundY - 1, H - 1), pick(["#d9773a", "#c8373f", "#f2d34b"]));

    return pixels(grid, backdrop);
  }

  const vector = { badge: monogram, initials: letterpress, sunset, terrain, marble, bauhaus, rings, bloom };
  window.drawAvatar = function (name, seed, initials, kitRate, prng) {
    const r = prng(seed + name),
      p = pick(r, palettes);
    const scene = {
      colors: p,
      x: r() < 0.5 ? 7 : 40,
      y: roll(r, 8, 12),
      night: r() < 0.28,
      waterline: roll(r, 42, 44),
      r: prng(seed + "sky" + name),
    };
    let size = 256,
      content;
    if (name === "pixel" || name === "duck" || name === "house") {
      size = 48;
      if (name === "pixel") content = pixelAvatar(r, scene, kitRate);
      if (name === "duck") content = duckAvatar(r, scene, kitRate);
      if (name === "house") content = houseAvatar(r, scene);
    } else if (Object.hasOwn(vector, name)) {
      content = vector[name](r, p, initials);
    } else {
      content = character(name, r, p, seed);
      if (!content) return null;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 ${size} ${size}" fill="none">${content}</svg>`;
  };
})();
