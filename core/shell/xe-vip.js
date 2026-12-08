/* ============================================================================
 * Xuper Eclectic — Contenido +18 (Réplica fiel del diseño Xuper Eclectic)
 * - Barra lateral izquierda retráctil igual a .home-tabs de Xuper normal
 * - Paleta oscura/esmeralda, tipografía Figtree y bordes angulares idénticos
 * - Tarjetas de pósters (282x404) idénticas a Películas y Series
 * - Pantalla de Detalles con portada grande, metadatos y sinopsis real
 * - Filtros de Catálogo +18 idénticos a #screen-filter (tarjeta angular + grid)
 * - Listado interno de canales +18 idéntico a #player-channels (.pc-row)
 * - 100% aislado del historial, favoritos y canales normales
 * - Compatible con Tizen 4.0–10.0 (ES5, sin gap en flex, sin aspect-ratio)
 * ============================================================================ */
(function (w, d) {
  "use strict";

  var ADULT_MOVIES_COL = 76302; // Recentes (56,303 películas +18)
  var ADULT_ANIME_COL = 76326;  // Anime +18 (3,390 títulos)

  var _active = false;
  var _pausedForPlayer = false;
  var _activeTab = "movies"; // live | movies | anime | filters
  var _rootEl = null;
  var _sidebarBgEl = null;
  var _tabsEl = null;
  var _pagesEl = null;
  var _detailEl = null;
  var _detailOpen = false;
  var _detailItem = null;
  var _donateModalEl = null;
  var _donateModalOpen = false;
  var _savedDonateFocus = null;
  var _savedCatalogFocus = null;
  var _focusEl = null;
  var _savedMainFocus = null;
  var _lastBackGuardTs = 0;

  var _activeFilterId = ADULT_MOVIES_COL;
  var _activeFilterName = "Recientes";

  var _state = {
    live: { loaded: false, loading: false, items: [] },
    movies: { loaded: false, loading: false, page: 0, hasMore: true, total: 0, items: [] },
    anime: { loaded: false, loading: false, page: 0, hasMore: true, total: 0, items: [] },
    filters: { catsLoaded: false, cats: [], loading: false, page: 0, hasMore: true, total: 0, colId: 0, items: [] }
  };

  /* Drawer interno de canales +18 */
  var _drawerOpen = false;
  var _drawerEl = null;
  var _drawerRows = [];
  var _drawerFocusIdx = 0;

  /* Control Parental / PIN +18 */
  var PIN_STORAGE_KEY = "xuper_parental_pin_v1";
  var PIN_MODE_KEY = "xuper_parental_mode_v1"; // "session" (primera vez al abrir app) | "always"
  var DEFAULT_PIN = "2027";
  var QR_TG_DONAR_DATA_URI = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAPAAAADwCAYAAAA+VemSAAAACXBIWXMAAAAAAAAAAQCEeRdzAAAQAElEQVR4nO1dbayVVXaWYAIJSFAk/FHBRDFqosYP/mgiMUZ+0iqNHU0DbSaB2KTQGaeDsRHatLW/imliUH8MdCYOOHGUjEFwiuIHFKbM6C0fSkZHKNTIVbwgyMe9F3raTfp2rof3fffae61nr7XP2U+y/sDde6291nrOec+79tr7kk5BQUG2uETbgIKCgngUAhcUZIxC4IKCjFEIXFCQMUQI/NFHH3Vuu+22ziWXXJJMxo8f31m7dq2E+bVIuRaKLFq0SGxtCxcuFLdPEuj5x2LNmjUXcillLB1X9u/fL2I/yzMHDx5UT2wnjz32mIgzKmivB00Sy/a1fbhIYsmSJerxdPLpp5+y1hHllfPnz6svvE6ef/55ljMcPvjgA/V1IEmCtM35DmmfxPyrV69Wj2GdOE5F+St0wCeffKK+WGSSz5w5U91+1NockLa5R0Okfdz5tWPnk0OHDoWvqZccMFaGhoaCneFw7733qtveJlzkbl8MBgcH1eOG8iH5r7UXFSNHjx4NDrbltboPFy7QH1BcSM/vckA7bkg/kv5SezGpE+rWW29Vt1tqLRrxRNpmba3afvT+1bFjx9QXwpFZs2YFB91h69at6raHBjMEVu2VnNfFXjtuHHHc8/qL69Amef3114Oc7cPo6Ghn0qRJUbbMmzdP1JY6uHpiSgJozyetn2oHFS7mMXa6HHO5JomNGzfi8qD1P4GB4sCqXVIk9sHavJIxSPVB0Cu52/i/7i1uiJLrrrtOfLFt2L17d5B9l19+eRK7rJLXAokpdVwJkrlYh9jlciklHFdC7Dt9+nTjXI0ekUwKJKZMmWLKTusEQ8+P1i8ZA5c7mpDwG5vAFkC11b1dtmJLPxKYUgbj2h9SQbAACIGptcK77roLtrAQDA8PmwkammDcOu7bb7/dOLf7PySBJfwn5X+XMxZw8803sz78aj1ihQwhuOGGG9RttpLksTqQ5LVE4NmzZ5NsSQWO/6IJbBFadi9btixpklfgbDhx+4oHBgYuCJK0obvHUhDYIrIgcEjgd+3aFTz/5s2bxexGJjUiuaTr0Bzh9GmjCexyJBTvv/8+PIZJCew+tUNw2WWXJUtoifk0k58DTbsr4R6ywPVP6nxqEpfzIdi5c2eU7VEETuGAsdL24kXadu1+YC40bU9hP3p8BbeTMLU/YuaCElgyMb744guSTt/v0ZQ2WyRA7vZzxrvcoMDlmoZPYuaBEThkg4WkI3wvZXzQ7gfmQtP2FPZzxlN/+kn7hLphJGbtMAIjkmP+/PlevWfPnjVpuxUC5G4/Z7zLDR9imyBScKZ2jNREIeM1HUGBVgulBDTsllwDMvck9CN9EzM+OwJzN8SHIMXjtKvlShzWRll7CkHbzxnvw44dO1R9EzM+OwIvXryYpR+F0Dps6Bqo50JTdMeUevqBwIjzsguBu8SdGsnRjwSVxLH2U4AkWa8TeMaMGYXAlPGajkDDZ/vKlStZ47n60evTnr9X87YQ2AiBrY/Pff5ezdtC4EQE9r344thuncASx94WAhcCqxKYq7/tA8BHEEo/b8i2VOm1cecvBK4ZIzVRKkdQNnNoE7ipzQ89XiqRYvRIfPs2zZ2KwKhNHIXAY8RdTsXRnxLVt2lsndeN99WJ3fbAmKtdq37gWDibnG1SxK2gSeBVq1YVAlPGI53g0y+F7nlD7++VHp/Cr1TU1VOl1sUZL6G/LwiMvNWAAnSiatqH9K2bmws0gbT1I31rhsAoR1Dgbj5HEnjFihWs+bnjUQkm5Z+2ud0jKnd9nPEuN7hrQPrVFIG//vprUQfccsstJL3PPPOMWoJKEJA73jKBtf3jcoOC66+/XtSnjgsUmCKww8svv5w8sXyn8nPBtRNdJ+5lAnPPlb7iiivE1kEVxwEpnbVjpCZqAvd+1vvuuy9In/UE9c3hA/rWRC6QBE6hfyzuv/9+li9D7qc+f/58OgJPnz49yBEOMTW2UIyMjEATVMpmVJ24FwjcNAflqk2Kfpcj0mvqlgceeCBYx5VXXpmOwJxAu0vTnnjiic4111xz0ZyPPPJI54033oieG2V3yLnPIaDUeduAIDIXUvNXL/ukz5XmrNEdSfvoo49eNJ/L5eXLl1/I7VjE2h1NYIlgS+Ktt94Ss5lzIocEmjZmcEB99OZCO2coa9yyZQvcjhBwcqv2XydOnEiacO/evdCFhUCSYLHklUjQNqJx67Rz584tBE5kBxX79u0j2TthwoTa8bUrCTkb2QIkCear0+ZOgNzn5+rPNXebfmY1roI68bRp02CLo2DPnj1kWylnS3PImwMBcp/fh48//pgcK/e3mpg8eTI7rxr/J3Rjd8zbPS4Q5CoEtj2/hA1jZdy4cUlsGoszZ84E2di2g63Vo6HJe+ONN4ovtg5vvvlmsG1SZYjcCYD8jZ3Cfgrc2+DQuG3fvj2JbY4jkjnV+r+bNm2KSuJXXnlFdNEVKHVebuJokpeiH6XDSj+vFGJjeO7cOYg969evj7LHVVda1+lTzEloJw8++GDnvffeI+8HHQv3hu6pp55i2xCCmPndiy8ppCJA1c/rRBJWCEyxxScu91wOhsLlusv5hx56CJ67JI9yjdCUUFDmnDp1auscnDquxHrq9LsSEhV1eqnjJeyvG0f9CRRqj2UhrY/yR6E/uq3InDlzIAHnzMHV7wP3Ny53vKbv6uByQDsPY8RxjgKyVwYHB9UXFSJ33nlnVMB98/rOdUb3+/bz+NifKrmR+Pjx4+S1BX+s1e1htiYcWE7gMh7fjKIpV199dfiaYhyhfYcuKsAO5RtUbzylaYQL7fxsktgqAMsj1D3TKeTw4cOcpXwLuRKAMr7tZZTEXmnOeEqcJeByRTtfK3Ec4kDEI75TMJDyzjvvSCzhW2jqRvJBIgHR45vmoBwKj9Tv3uynInAFV+rRylvHGQnY2NGdKSjfWBYJzBHr+vsNxSMRQPYL504gbf39huKRCGgSAGlbIXB+KB4JBLpfOHcCaevvNxSPBEKbAGj7ctffbygeCYQ2AdD2WdYv2TTSKygEDgSaAJy9yDFvxUNEYi800nf9iOKVQKRKwu5x7sa/Nqxdu9YMeepuJyzkxaDVM65ndNasWUGtaN3jnfNjx3PhGg8oyeFrUBgLS4noYhNrh2s5PHDggKg9dYi9SQL9uFzlRkjsQ1A9DcWe+e3Gu/j6xgcdasftKY3t6QxFbJ2WAgsEjrnQW/vbLITISDTlhlRuxu7iqxDaS177P23O5f4OSgFkcmsTmHs3ktbTkIM2eX02aM/vi22tvlAjuEkudfZSrP7cCaytnwPKfmskuDdDoueP8U1yAqdIokJgmwSm2J+zbg3eFAIH2mb95gZt33PtR4Lb642evxCYqJ9rWyEwzn5N/drzZ0NgJ65uiQQ6wQuBcfZr2ICcX6qGX6uLYgCCwCHCfXMa8thrcf6xsELg2D0CqWKPrvNyIdVLngWBK+HW6iinPnDQLwTmEA0de3SdlwtODb8OWRE4BQFyn19TP9r+FPahIb3+7AjMrSNrEww9v6Z+SmzQsbdMYO5prnXIjsDcQGgTDD2/tn5t+y0TGLH27AjcdleqhBO50J5fWz/SfkqDg2UCI/YQ1P5rWzsYBYh2MisJqD0/RYembpTtVPstE9ghCYEd6kgYAos9oRZ0SEGDvBS90nbH2G+VvBWSEJgC7X5fH6j9wDkSmIuqjuskBKkIrH18jtTpJr5+3pCyUh2iM8pygrpLq1N80tchBwJzbEtBYE1wckfDL1Hesur8CkhHc3Vro62UQXmSQieqNhDkRfpGnMAp+n059vU7gbUJaNk/6Fs3fTBBYO0gUOwrBC4EjrGtLwgce4iXJAqBcfZxY2/ZP9VL2Z4nMLdOjIYWgSltYRbAsY0be+v+QZHX11Lo0980Ptpj3DoxGqkJzOnpTA1EjZ+KHPyjRd4m/W3jWz0mdS60T9A9n6h+XcT9wL0OKf/E1PjrRDJ3xgrl9FYJNHqM6+CYRVOJ3FSr842nHMnK0V8I7IeEfySIG5o71HkGBgYk3ERGcDODRK0QGUCubVz9hcDt4PoHQV5J3alhrhuJ2/PpG89dG6Kns5/QywR2516nhjiB3SMEx4nu8dRrNGP8zJkzWUH0jdci8FPbRjt/sO4LkqzYPgqzwwfN3OLGhps7CIgTmHtvD7eW6Bvve7HmA7dWKIklP/sdmbRN4uZICc3c4saGmzsI1Grl1PrQTvTp4Izn1up8ElpOaMIf/3yITdxueeSVIRHbfPD5qO24YSR5U+WONET7gVM4sE2X9ng0eZe/e06cuN3idCARmwdo8obE3wp5L9jCGpyQsKHoLhmF1uW44yVx9MRpOHG7xelEIAURLeZjCLr3F7RBvB/YgrNi68S+8Rr4iy1nk5O3EqdbGtoktU7gUNsg3UjajuLqthLk34x01MhbibNBEtoktRLbOsRcT1oI3AX0HbJUfH1qWJ28lThbpKBNUguxjfVN7RiEojah1Hm54ATJZ//Bgwfh9v/NTv1v3m7521/JrE2bpIXABEVtkqJfGElgV4tE4uSZEXWyNomzjQttkvY9gXNwEpLA6DVok9QnXGiTVDs3mxDbS0622u3z5Dgn9VlZsWUg6noQ+17/6Re/USeoT1b94tesNWqT1CKBOfa1Wq3pEK06rFZyfNmx/+1byZfK/u0uB0qd4ZwKsfbWIbgfOJUzKIFDAEVgn0/+6GdH1YlJFWerpn/rQOn1tkBgafuimhk0yJvKyUgCt9mvSch1e051/u5fPwsao+Vfrbml0PcERr8F1iDwX/34vaSE/bPXTtTaETLH8v+1WcO/bbDUKVYHRCtqdgRGOzo1gV3rwB+uG0xC3B9tO9S69pC5nM0xbQ/o3CoE7hQCpyTwgQ7+8XnVf9DWHjrvpwr+Rc6PBuIJIbgfmCJtPZ0UaDmaejSsZBC+9xZmy+SCn37W+ex82PpDdTy5PVBBh09gX25ZJjDCPpNlJMrc0m+kpUoRoT6RJu6G/4z3QYy+UEj4UOL00bGSulU09ly1OpBZxn1NH0K4FETiSnfQtQn877/93OtXH+lyITCagKn3ICQhcKgyDom1yemTprN/NQhMhfvbP/nJbxv//929h7MlcEhu+aDVC56MwFRlTSJxAZam+MpYKQj8yefHSHE6M/L7kyrX/1f7337vR1uzJjA1t9qgfWhdFgSm1HG1SdomvnZCJIFD4Gq9IWP/9Md7sycwd4+A9rGxWRCYe+6ztvgQmgQUkvz9rrD4jB37g5/SBqMf4Stox4djGxpZEDj3R2gfQh/DKCShvlj+1alvz/fnv6QdTDdEtKMQGIskBOY4N6SlUJuonACGjA8hy9INhzrfNOjkEOvX59IR2AEZo9jLxSjtsikQqttsP7BEd4mkhJYSumt9TYglTvUNW/fv6979KMjWv/63/05KYAdkrELfSFP3AKQCNXccVDdyhDg9dKNFitZDCXAIXCff+Xn4pYfgHQAADP1JREFUDQscfU2QjEWqTTZWCBwCla2U6KtbcgJiK2UoYvU427vBia0PhcAXQ6WZoW2s7yUX5YKrnOC2Voh/C78YdnJmrJ66bSGc2PqAvtwsx7wyR2BfLY/S0ZETUO2ED677vHOcaEPM/E3thJzY+sDt5ikETkBg9P3AFvHDn2wTJ3Al/7xpX6vu2BLSD//l3dr5kLFB3w9cCCxAYJLRmTmZAhSBKznQoPeXx2WbGJCx0SSv1dxSa+ivG0ctNTVtOE99dK0kvgO487db/nLdxTXSmHl8b7oRBOCWMXuRvA6qJ3JwyGfp+k8JcHZDhcro/+kc2+wQIpRCleQHq3YZyXJumTxSRwLopu6QO1ypeG7TQDISx8rzm4nn8zCgvYlHew8B+37g3Akca/eiRYtY81PHt0GboD5Bg7sHoVdztym3CoEDbUf3jA6d1LvQ2/vofFL+wu9uaJIXfWQxd+21Y2Im6mcCp+gZ/f5WezcUOptSQJPAKa6O5ay9dkzMRG1i4U0wx37fpWWpPry+OnlGnbSVOFtSoN/fNJsgsAUgA5ly/XsYbX5Ssifm9PZIaJLXQu6KEZgymVUnODTViakieWgdF//4vh6J/4F3k2gQtL99tXM31j6xdkILj85jIX0MrmbP6InTmMPf2+TU2VG/YUKwQF5NAnPsg1ldVw4IAcLBuSfB0jfxb6idDi60S0HasUtpHyTjuD2hOfeUpsCCl74UJ66bUwK5klcqdqntg2RcmxHcQ+24PaU5JAEV313/OzZx3RyS0CahZuzQ7Y61/mZbXTdpixHcc6G5xXbrSRCDk2dGOku30MtO7m/dGAS0SagZO+71oSYIzD3dD306YOzFUpYJbAVWXkZpxU4jt8QzjuuoFI62nAQ5Q5uAFmLXFwRuMob6Cc4Ft05cCFwPbQJaiF3q3BKxOvbRaeXKlVHjpbBixQqTSZATcn9sRsUO8Thdh0arLZcDKIgZZykJuueVaFWswK3Ra+dGHVLGTjo2a9asiV933T9qB4jr6NixVEdKJEGM/VLgzK+dG21njqeIXdPYFCSutSfESCsS62TuWKkk4OjXnt9y7LnnRvuA7gWPsa8QWHjtXFifP+fYo+fmImb+7AhMaZrQTFAurM+vHX+kfb5ecN+LKS5i1p4dgbmO4DpRwj6Ofl+S+dCWhNwPRwvx15yfi5gPCPF+YKSgz41OkWAS+rngzquZA2jbfPcLN+WWFELX3arZ/WhHFqaliduNqs67atWq1r9btmxZsgTrhkuY2JcvsZdZO1Sxjb3uRCs3fJDSQ32c9uVWLNz8zr++5p2kOw/QgULZgiCwtF7JOnEMQmytKwVZIzAnt1IiuWWxAabOIWUDMtC9mmTc2FomsPYHZBOSR53yuOpD21j32NwGxPbJENu19SPBjS06N3L2bRNUrEIHiTMWHWRt/WhoxpYyPmff1sEcgbmljBRvmq0mmIUk48QmRS85R7glPATMERg9XptA2vrRQPuGOz53/3ZDzaI65xw7dow01v1dzPipU6eqB1hbfwrU2eX79g2JDXc8R5weS1CNePVCJ6c6byEwDdXGf4nH5jqpeslTxnasWHmcFu0HFjWMOb9GUHMhsHZstVsSpSW0xMQd/625KApSB5o7v2YwtW3zgXNjhcRN9dpk0/S9b/1R/pR2ssTWMu78loOYu34uNGOj7XvfHoAofyKczIV2kiLXnrt+LjRjY933Uf6UdrLEJWfc+XMOonX9XGjGBi0a/cTlN7CwaNpG+Y3KvbWRC83YWI9/lD8lHS15xWjd/Nw6sXbwmtaVUr+EDRxoEwwtvjqxdD+xSD8w6m5gqToxWnwNFGMhrZvSM1oHbj+v62GO6UfWJlgqoT5Osy/rY43uMYQEKIUOhH6UXSnXjwCSzMg6cSFwF9AJxE2GuXPnCq30Yri50cSySF4p27i2+95P1Nos7YTc4QtCtYUPNb9mAnPtS1Gjt7p2CdtjxhcCdwGdQJYTOIV9ltdfCNwDKASOt618AxcCq8MygSX2IiPtQ89fCFwzRtoJuQOZQJaTl2tjSKnPqg80yUvRXztG0gG9AEQCcS7diq3zxgJJ3LGIrdEjgSBuSOzUCDx9+nTop1eb7NixQ2IJ/w+JBOLekucLesz81PKTBIli9FNP1PAh9rQW6tqRJ3IkJ/D48ePViNstu3fv5izl9w4RIDBnHb5ER/fzIsgrMTYX/RwkI7CF61ZQDubOz92+ybUPPT9nvMTRRxz93LVz9wBw9deOCVUyefJkdZIiSZw7wSwTWHs8WjcXUAIPDg6qEzNE3O/EGHBPTdAmmGUCSdSJOePRurmAEfjEiRPqhIyROXPmiDuSM1aCYNx+3rbf2JS90EjfUfyH1M/VzUWMfpJV2kREEqIOTW8y0X6igvsOog7U410pqBtHLTdx9SPfQqMBITA3KZcvX97Ztm3bhW/xUHz44YedZ599tnPHHXckJzEF3O4diZ1VBw4cYJetLPiygqb+HNfeatWrr74aFeQXX3wRssBvvvmmc+mll6onHvfED9TGjELgfHXH6m+1KjS4V111FWRh3XjhhReCbRsaGhLTb5UE3CeCQuD81t5o1dNPPx0U2JhHZC40ko9b59WuJRYC29Qdq7/RKmpAr732WtiCKNi3bx/Z1iNHjrD15U6A3O3vVd2x+mv/tbqYykJAKUiZgLkTwLL9EjuxOPDp1n56qh1T948TJkwgBdO9AbWCQuD8fwP3u36xM7EsBDMUW7ZsMU9gNNDkRa6Bez9wKv3o+4FDz42OJnAsNm/e3Jk/f35n2rRpF8159913d5588snoua0RGH2CxqxZs6KJ6GrH7gnKiQaB3eNoig8ctKAfq32IIrDr/w3FggULghwzbty4YB0jIyMmCIxuwOdu3KgDdYumBLRJhxAtRBE4BMPDwyzHLF26NGxBBgiMhPW90D5oE63XSAwlsHtcTu0c32MlFz47fVdqoPVz/VgIXAh8AZTH2RC55557SHqfe+451QREoxDYrmgARmAtB+3fv181AbVrhYXAeqLxQgtC4E2bNsGcRFqUcgIigb7ft21+ibfq2iRDS2pACKztIG0Cpwgk0n8LFy6Erqdu/l6SlMiOwKtXr2bp5yLG5tiyknsr7F7KtY0P7QeWgrPJ2Ya8LdEh9omDemdzqjukpXOjQnYEdptAOPq54NhORRMhJWyTQN28aCKjd0qF7ARDSCyyIzBXPxdo26ub22NIQvm2Qq4fDSQRqPNbI3EhcCA0bU8xnjN/7DUrVFDO7eKgEDiRIzj6uSgExs6vqb8QOJEjOPq5KARunpty7jNSP/XFVczchcBCMmPGDJZ+DtauXatO4LY5kIlSoa0ElAJI/doEjllDdgRevHgxSz8HKQIUO0/Ih4v7Ww7QdWIfepW8MWvJjsCU60SlnIM44ULTdzESWx6qjmWKHV/1C3PHo4S6K43T+unbA+CQHYEp4I7nnvts1XccCSESYjzlZgUHZOycxNaZUXmTVTPDvHnzvHrPnj1r0naqfqRurlBIiPQ9d3yK+CFtq50zRhEFiMu/Kdi5cydrjraNFCnWgE5ATfspdWLkeK5we70RvocRWMLgsXL48GGSziVLlpgmkLZ+bfu1xyPXjratds4YRSmNdvLaa6+J6fMh5ExsDQJoC9r/lv3HBTe3atcb44SBgYEgwzlGnzt3TlQX2t42ceUXTf0pEpg7h2+8rwSmHTvu+kL1RxGYGkyO8bt27Qqef8OGDWJ2aydAanKm8pvEujV8JwnJ3ElKYDRQdsf2jPpqhZR+39yQmnxa5zJXewSyPBfaIolnz54Nt1nKLzn4MxZa357ofuQKoTcnoFGrmVpKuemmm1LbW4tTp04l+9BBErgXSKxF4FS+09Z/kT2N/2HIaT5QbXWfnmhdvlqh78Mxd2gSGN2PbDF2bAJrJ92UKVOS2olO0NyhSWC0/yzGrlHr6dOngxx3++23p7S7s3fv3iD7pG6V89Xy0OOto21tlJd1HPKiXwZajF2rVmufgFbsatLBrfNK1Ro1we3X5RA4BazFzrvqWGdu3LhR1NDR0dHOpEmTomx5+OGHRW1x4AbQSgIgwOkXtkzeJhs1Y+ddObo9Cy2uzhqD7hMe0Xf9SkMzwTmgxDT1WdSpY9/dh94GUmS1SciRGFir9YVC0hepgYopFdqxD10z2TJtIsbI0aNHRZ2YAwk450pbgCZ5ffrRiClTBVmlTcgQcZs7UjnRErQJwIWm/dqxj1l7sFVfffWVOjmRQZ45c2YhgCLabJfYiNMG7dgnITBVmYa89NJL0c6rYLHWF4JeJnCv13mTEtjhyJEj6qR18vjjj3OWcRGa9ORS6smVvA7a505rxz5Uv4hXhoeHOxMnTkxOXNf/i0KuBKjQS7antt+a/uB+4IKCgjxQCFxQkDEKgQsKMkYhcEFBxigELijIGP8D0gsQDG31pj0AAAAASUVORK5CYII=";
  var QR_DONACION_BOT_DATA_URI = "data:image/png;base64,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";
  var _pinUnlockedUid = "";
  var _pinModeActive = false;
  var _pinKeyHandler = null;
  var _parentalPanelRefresh = null;

  function getCurrentTgAccountId() {
    try {
      if (w.XuperTgAuth && typeof w.XuperTgAuth.getSession === "function") {
        var s = w.XuperTgAuth.getSession();
        if (s && s.user && s.user.id) return String(s.user.id);
      }
    } catch (_) {}
    return "anon";
  }
  function pinKeyForAccount() {
    return PIN_STORAGE_KEY + "_" + getCurrentTgAccountId();
  }
  function pinModeKeyForAccount() {
    return PIN_MODE_KEY + "_" + getCurrentTgAccountId();
  }

  function getSavedPin() {
    try {
      var p = w.localStorage && w.localStorage.getItem(pinKeyForAccount());
      if (p && /^\d{4}$/.test(p)) return p;
    } catch (_) {}
    return DEFAULT_PIN;
  }
  function isDefaultPin() {
    return getSavedPin() === DEFAULT_PIN;
  }
  function saveCustomPin(pinStr) {
    try {
      if (w.localStorage && /^\d{4}$/.test(pinStr)) {
        w.localStorage.setItem(pinKeyForAccount(), pinStr);
      }
    } catch (_) {}
    _pinUnlockedUid = "";
  }
  function getPinMode() {
    try {
      var m = w.localStorage && w.localStorage.getItem(pinModeKeyForAccount());
      if (m === "always" || m === "session") return m;
    } catch (_) {}
    return "always";
  }
  function setPinMode(m) {
    try {
      if (w.localStorage) w.localStorage.setItem(pinModeKeyForAccount(), m === "always" ? "always" : "session");
    } catch (_) {}
    if (m === "always") _pinUnlockedUid = "";
  }
  function needsPinGate() {
    if (getPinMode() === "always") return true;
    return _pinUnlockedUid !== getCurrentTgAccountId();
  }

  var ICONS = {
    /* Íconos exclusivos de +18 (diferenciados visualmente de la app normal) */
    live: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2c2.8 3.2 5 6.1 5 9.2A5 5 0 0 1 7 11.2C7 8.1 9.2 5.2 12 2z"/><circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/><path d="M4.5 18.5c2.2 1.8 4.8 2.5 7.5 2.5s5.3-.7 7.5-2.5"/></svg>',
    movies: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h18v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8z"/><path d="M3 8l2.5-4.5h13L21 8"/><path d="M9.5 3.5L8 8"/><path d="M14.5 3.5L16 8"/><path d="M12 12.2c.9-1.1 2.7-.9 3 .5.3 1.4-1.2 2.7-3 4.1-1.8-1.4-3.3-2.7-3-4.1.3-1.4 2.1-1.6 3-.5z" fill="currentColor" stroke="none"/></svg>',
    anime: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 10L3.5 3.5L9.5 6.8A8 8 0 0 1 14.5 6.8L20.5 3.5L19 10c.6 1.2 1 2.5 1 3.9 0 4-3.6 7.1-8 7.1s-8-3.1-8-7.1c0-1.4.4-2.7 1-3.9z"/><path d="M8.5 13l2 1.2-2 1.2"/><path d="M15.5 13l-2 1.2 2 1.2"/><path d="M10.5 17.5h3"/></svg>',
    filters: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="6" x2="20" y2="6"/><circle cx="9" cy="6" r="2.2" fill="currentColor"/><line x1="4" y1="12" x2="20" y2="12"/><circle cx="15" cy="12" r="2.2" fill="currentColor"/><line x1="4" y1="18" x2="20" y2="18"/><circle cx="10.5" cy="18" r="2.2" fill="currentColor"/></svg>',
    exit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
    reset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8.1 8.1 0 0 0 -15.5 -2m-.5 -4v4h4"/><path d="M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="6,4 20,12 6,20"/></svg>'
  };

  function el(tag, cls, text) {
    var node = d.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = String(text);
    return node;
  }

  function clearEl(node) {
    if (!node) return;
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function bridgeCall(method, params, cb) {
    if (w.__xuper && typeof w.__xuper.service === "function") {
      w.__xuper.service(method, params || {}, cb);
    } else if (w.XuperService && typeof w.XuperService.call === "function") {
      w.XuperService.call(method, params || {}, cb);
    } else {
      cb(new Error("Servicio no disponible"), null);
    }
  }

  function normImg(url) {
    if (!url) return "";
    var s = String(url);
    if (s.indexOf("http://") === 0 || s.indexOf("https://") === 0) return s;
    if (s.indexOf("//") === 0) return "https:" + s;
    return s;
  }

  function injectStyles() {
    if (d.getElementById("xe-vip-styles")) return;
    var st = d.createElement("style");
    st.id = "xe-vip-styles";
    st.textContent = [
      /* Tarjeta de entrada en Configuración -> Contenido adulto (paleta rojo rubí suave) */
      ".xv-settings-cr { position:relative; width:100%; max-width:1180px; padding:12px 0 0 0; box-sizing:border-box; font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display','Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif; }",
      ".xv-cr-card { position:relative; width:100%; padding:34px 44px; border-radius:14px 28px 14px 28px; background:linear-gradient(155deg,#20151b 0%,#141016 55%,#0e0c11 100%); border:1.5px solid rgba(251,113,133,0.26); box-sizing:border-box; box-shadow:0 22px 54px rgba(0,0,0,0.55); }",
      ".xv-cr-badge { display:inline-block; padding:8px 18px; border-radius:6px 14px 6px 14px; background:rgba(225,29,72,0.18); border:1px solid rgba(251,113,133,0.48); color:#fda4af; font-size:19px; font-weight:800; letter-spacing:1.2px; text-transform:uppercase; margin-bottom:18px; }",
      ".xv-cr-badge.is-gold { background:rgba(245,158,11,0.22); border-color:rgba(251,191,36,0.48); color:#fde68a; }",
      ".xv-cr-title { font-size:44px; font-weight:800; color:#f8fafc; margin:0 0 14px 0; line-height:1.15; letter-spacing:-0.02em; }",
      ".xv-18-tag { display:inline-block; padding:2px 14px; margin-left:8px; border-radius:8px 14px 8px 14px; background:linear-gradient(135deg,#9f1239 0%,#e11d48 100%); color:#ffffff; font-size:34px; font-weight:900; vertical-align:middle; }",
      ".xv-cr-desc { font-size:24px; color:#cbd5e1; line-height:1.5; margin:0 0 28px 0; max-width:1020px; }",
      ".xv-cr-perks { display:-webkit-box; display:-webkit-flex; display:flex; width:100%; margin:0 0 32px 0; box-sizing:border-box; }",
      ".xv-cr-perk { -webkit-box-flex:1; -webkit-flex:1; flex:1; padding:22px 24px; margin-right:18px; border-radius:10px 20px 10px 20px; background:rgba(255,255,255,0.04); border:1.5px solid rgba(255,255,255,0.10); box-sizing:border-box; }",
      ".xv-cr-perk:last-child { margin-right:0; }",
      ".xv-cr-perk.is-movies { border-top:3px solid #e11d48; background:linear-gradient(180deg,rgba(225,29,72,0.12) 0%,rgba(255,255,255,0.03) 100%); }",
      ".xv-cr-perk.is-live { border-top:3px solid #f43f5e; background:linear-gradient(180deg,rgba(244,63,94,0.11) 0%,rgba(255,255,255,0.03) 100%); }",
      ".xv-cr-perk.is-anime { border-top:3px solid #fb7185; background:linear-gradient(180deg,rgba(251,113,133,0.10) 0%,rgba(255,255,255,0.03) 100%); }",
      ".xv-cr-perk-k { font-size:17px; font-weight:800; letter-spacing:1.2px; text-transform:uppercase; margin-bottom:8px; color:#fda4af; }",
      ".xv-cr-perk.is-live .xv-cr-perk-k { color:#fb7185; }",
      ".xv-cr-perk.is-anime .xv-cr-perk-k { color:#fecdd3; }",
      ".xv-cr-perk-t { font-size:25px; font-weight:800; color:#ffffff; margin-bottom:6px; }",
      ".xv-cr-perk-s { font-size:19px; color:#94a3b8; line-height:1.35; }",
      ".xv-cr-open-btn { display:inline-block; padding:18px 42px; border-radius:6px 16px 6px 16px; background:rgba(255,255,255,0.08); border:1.5px solid rgba(251,113,133,0.28); color:#ffffff; font-size:26px; font-weight:800; cursor:pointer; -webkit-transition:-webkit-transform .15s ease; transition:transform .15s ease; }",
      ".xv-cr-open-btn.is-focused { background:linear-gradient(135deg,#9f1239 0%,#e11d48 100%) !important; color:#ffffff !important; border:1.5px solid #ffffff !important; border-top:3.5px solid #fda4af !important; outline:none !important; -webkit-transform:translateZ(0) scale(1.04); transform:translateZ(0) scale(1.04); box-shadow:0 8px 26px rgba(225,29,72,0.52) !important; }",
      ".xv-cr-note { margin-top:18px; font-size:20px; color:#94a3b8; line-height:1.4; }",
      ".xv-cr-green-note { margin-top:22px; width:100%; padding:26px 34px; border-radius:12px 24px 12px 24px; background:linear-gradient(155deg,rgba(6,78,59,0.40) 0%,rgba(9,32,26,0.78) 100%); border:1.5px solid rgba(52,211,153,0.48); box-sizing:border-box; box-shadow:0 16px 40px rgba(0,0,0,0.45); }",
      ".xv-cr-green-tag { display:inline-block; padding:5px 16px; border-radius:6px 12px 6px 12px; background:linear-gradient(135deg,#059669 0%,#10b981 100%); color:#ffffff; font-size:18px; font-weight:800; letter-spacing:1px; margin-bottom:12px; }",
      ".xv-cr-green-text { font-size:22px; color:#ecfdf5; line-height:1.48; font-weight:500; }",

      /* Contenedor principal de Contenido +18 (paleta oscuro + rojo rubí suave) */
      "#xe-vip-root { position:fixed; left:0; top:0; width:1920px; height:1080px; z-index:9400; display:none; background:#0b0d12; color:#f5f5f7; font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display','Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif; overflow:hidden; }",
      "#xe-vip-root.is-open { display:block; }",

      /* Brand logo arriba a la izquierda (igual a .home-brand-logo) */
      ".xv-brand { position:absolute; left:52px; top:28px; height:76px; z-index:120; pointer-events:none; display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-align:center; -webkit-align-items:center; align-items:center; }",
      ".xv-brand img { height:68px; width:auto; object-fit:contain; }",
      ".xv-brand-pill { margin-left:14px; padding:5px 14px; border-radius:6px 14px 6px 14px; background:rgba(225,29,72,0.18); border:1px solid rgba(251,113,133,0.48); color:#fda4af; font-size:19px; font-weight:800; letter-spacing:0.8px; }",

      /* Fondo degradado cuando se expande la barra lateral */
      ".xv-sidebar-bg { position:absolute; left:0; top:0; width:560px; height:1080px; background:linear-gradient(90deg,rgba(14,10,14,0.98) 0%,rgba(14,10,14,0.92) 55%,rgba(14,10,14,0) 100%); z-index:95; opacity:0; pointer-events:none; -webkit-transition:opacity .18s ease; transition:opacity .18s ease; }",
      ".xv-sidebar-bg.is-on { opacity:1; }",

      /* Barra lateral izquierda retráctil (.xv-tabs) */
      ".xv-tabs { position:absolute; left:0; top:160px; width:354px; height:560px; z-index:100; display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-orient:vertical; -webkit-flex-direction:column; flex-direction:column; }",
      ".xv-tabs.is-collapsed { width:110px; }",
      ".xv-tab-item { position:relative; height:80px; width:331px; z-index:102; -webkit-flex-shrink:0; flex-shrink:0; cursor:pointer; }",
      ".xv-tabs.is-collapsed .xv-tab-item { width:110px; }",
      ".xv-tab-pill { position:absolute; left:40px; top:-2px; width:291px; height:81px; border-radius:8px 18px 8px 18px; background:linear-gradient(90deg,#9f1239 0%,#be123c 58%,#e11d48 100%); box-shadow:0 6px 22px rgba(225,29,72,0.40); display:none; }",
      ".xv-tab-item.is-focused .xv-tab-pill { display:block; }",
      ".xv-tab-icon { position:absolute; left:78px; top:23px; width:33px; height:33px; color:#8e95a3; }",
      ".xv-tab-icon svg { width:33px; height:33px; display:block; }",
      ".xv-tab-item.is-selected .xv-tab-icon { color:#f43f5e; }",
      ".xv-tab-item.is-focused .xv-tab-icon { color:#ffffff; }",
      ".xv-tab-title { position:absolute; left:121px; top:0; width:200px; height:80px; font-size:29px; font-weight:600; letter-spacing:-0.015em; line-height:80px; text-align:left; color:#b9b9b9; white-space:nowrap; overflow:hidden; }",
      ".xv-tab-item.is-selected .xv-tab-title { color:#ffffff; font-weight:700; }",
      ".xv-tab-item.is-focused .xv-tab-title { color:#ffffff; font-weight:700; }",
      ".xv-tabs.is-collapsed .xv-tab-title { display:none; }",
      ".xv-tabs.is-collapsed .xv-tab-pill { display:none; }",
      ".xv-tab-sep { width:56px; height:1px; background:rgba(255,255,255,0.1); margin:16px 0 16px 68px; }",

      /* Área de páginas principal (a la derecha de la barra colapsada) */
      ".xv-pages { position:absolute; left:126px; top:0; right:0; bottom:0; overflow:hidden; box-sizing:border-box; }",
      ".xv-page-wrap { width:100%; height:100%; padding:36px 52px 24px 24px; box-sizing:border-box; display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-orient:vertical; -webkit-flex-direction:column; flex-direction:column; }",

      /* Encabezado de sección (con espacio libre a la izquierda para ECLEX TV +18) */
      ".xv-sec-header { display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-align:center; -webkit-align-items:center; align-items:center; -webkit-box-pack:justify; -webkit-justify-content:space-between; justify-content:space-between; height:60px; margin-bottom:22px; padding-left:224px; box-sizing:border-box; -webkit-flex-shrink:0; flex-shrink:0; }",
      ".xv-sec-head-left { display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-align:center; -webkit-align-items:center; align-items:center; }",
      ".xv-sec-icon { width:34px; height:34px; margin-right:16px; color:#fb7185; display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-align:center; -webkit-align-items:center; align-items:center; -webkit-box-pack:center; -webkit-justify-content:center; justify-content:center; }",
      ".xv-sec-icon svg { width:100%; height:100%; display:block; }",
      ".xv-sec-title { font-size:42px; font-weight:800; color:#ffffff; margin:0; letter-spacing:-0.02em; }",
      ".xv-sec-count { margin-left:18px; padding:7px 20px; border-radius:6px 14px 6px 14px; background:rgba(225,29,72,0.18); border:1px solid rgba(251,113,133,0.44); color:#fda4af; font-size:24px; font-weight:700; }",

      /* Scroll de catálogo */
      ".xv-scroll { -webkit-box-flex:1; -webkit-flex:1; flex:1; overflow-y:auto; overflow-x:hidden; padding:18px 16px 48px 16px; box-sizing:border-box; scrollbar-width:none; }",
      ".xv-scroll::-webkit-scrollbar { display:none; }",

      /* Cuadrícula de pósters (5 columnas exactas) */
      ".xv-grid { display:-webkit-box; display:-webkit-flex; display:flex; -webkit-flex-wrap:wrap; flex-wrap:wrap; }",
      ".xv-card { position:relative; width:304px; height:432px; margin:0 24px 28px 0; border-radius:8px 18px 8px 18px; background:#10151f; overflow:hidden; cursor:pointer; box-sizing:border-box; -webkit-transform:translateZ(0); transform:translateZ(0); -webkit-backface-visibility:hidden; backface-visibility:hidden; -webkit-transition:-webkit-transform .16s ease, box-shadow .16s ease; transition:transform .16s ease, box-shadow .16s ease; }",
      ".xv-card:nth-child(5n) { margin-right:0; }",
      ".xv-card .p-img { position:absolute; left:0; top:0; width:100%; height:calc(100% - 48px); object-fit:cover; background:#10151f; border-radius:8px 18px 0 0; display:block; }",
      ".xv-card .p-title { position:absolute; left:0; right:0; bottom:0; height:48px; padding:0 14px; font-size:22px; line-height:48px; font-weight:600; color:#e5e7eb; background:#10151f; border-radius:0 0 8px 18px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; text-align:center; }",
      ".xv-card.is-focused { -webkit-transform:translateZ(0) scale(1.04); transform:translateZ(0) scale(1.04); z-index:40; box-shadow:0 12px 28px rgba(0,0,0,0.72), 0 0 0 3.5px #f43f5e; }",
      ".xv-card.is-focused .p-title { color:#ffffff; background:#23131b; }",

      /* Cuadrícula de canales en vivo +18 */
      ".xv-live-grid { display:-webkit-box; display:-webkit-flex; display:flex; -webkit-flex-wrap:wrap; flex-wrap:wrap; }",
      ".xv-ch-card { position:relative; width:394px; height:106px; margin:0 22px 20px 0; padding:0 22px; border-radius:8px 18px 8px 18px; background:linear-gradient(180deg,#181c26 0%,#10141e 100%); border:1.5px solid rgba(255,255,255,0.10); display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-align:center; -webkit-align-items:center; align-items:center; box-sizing:border-box; cursor:pointer; -webkit-transition:-webkit-transform .16s ease; transition:transform .16s ease; }",
      ".xv-ch-card:nth-child(4n) { margin-right:0; }",
      ".xv-ch-card.is-focused { background:linear-gradient(90deg,rgba(159,18,57,0.90) 0%,rgba(92,14,36,0.80) 100%); border-color:#fb7185; -webkit-transform:translateZ(0) scale(1.03); transform:translateZ(0) scale(1.03); box-shadow:0 10px 26px rgba(225,29,72,0.38); z-index:20; }",
      ".xv-ch-num { width:48px; font-size:26px; font-weight:700; color:#fda4af; margin-right:12px; -webkit-flex-shrink:0; flex-shrink:0; font-variant-numeric:tabular-nums; }",
      ".xv-ch-logo { width:68px; height:48px; object-fit:contain; margin-right:16px; -webkit-flex-shrink:0; flex-shrink:0; }",
      ".xv-ch-info { -webkit-box-flex:1; -webkit-flex:1; flex:1; min-width:0; }",
      ".xv-ch-name { font-size:23px; font-weight:700; color:#f5f5f7; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }",
      ".xv-ch-sub { display:inline-block; margin-top:4px; padding:2px 10px; border-radius:999px; background:rgba(225,29,72,0.18); border:1px solid rgba(251,113,133,0.40); color:#fda4af; font-size:14px; font-weight:700; letter-spacing:0.4px; }",

      /* Indicador pasivo de scroll infinito (sin botón "Cargar más") */
      ".xv-more-status { width:100%; text-align:center; padding:16px 0 32px 0; font-size:22px; font-weight:600; color:#fda4af; opacity:0.85; }",

      /* ================================================================
       * FILTROS DE CATÁLOGO +18 (paleta rojo rubí suave)
       * ================================================================ */
      ".xv-flt-body { display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-flex:1; -webkit-flex:1; flex:1; overflow:hidden; }",
      ".xv-flt-card { width:382px; height:100%; margin-right:26px; border-radius:12px 24px 12px 24px; overflow:hidden; border:1.5px solid rgba(255,255,255,0.16); background:rgba(24,20,26,0.94); box-shadow:0 20px 50px rgba(0,0,0,0.55); display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-orient:vertical; -webkit-flex-direction:column; flex-direction:column; -webkit-flex-shrink:0; flex-shrink:0; box-sizing:border-box; padding:20px 12px; -webkit-transition:width .2s ease; transition:width .2s ease; }",
      ".xv-flt-card.is-collapsed { width:54px; margin-right:18px; padding:16px 0; border-radius:10px 16px 10px 16px; border-color:rgba(251,113,133,0.38); background:linear-gradient(180deg,rgba(32,20,28,0.95) 0%,rgba(16,12,18,0.92) 100%); -webkit-box-align:center; -webkit-align-items:center; align-items:center; -webkit-box-pack:center; -webkit-justify-content:center; justify-content:center; }",
      ".xv-flt-card.is-collapsed .xv-flt-col-title, .xv-flt-card.is-collapsed .xv-flt-list { display:none; }",
      ".xv-flt-summary { display:none; -webkit-box-orient:vertical; -webkit-flex-direction:column; flex-direction:column; -webkit-box-align:center; -webkit-align-items:center; align-items:center; -webkit-box-pack:center; -webkit-justify-content:center; justify-content:center; width:100%; height:100%; }",
      ".xv-flt-card.is-collapsed .xv-flt-summary { display:-webkit-box; display:-webkit-flex; display:flex; }",
      ".xv-flt-arrow-ic { width:34px; height:34px; border-radius:50%; background:rgba(225,29,72,0.22); border:1.5px solid rgba(251,113,133,0.65); color:#fda4af; font-size:22px; font-weight:900; line-height:32px; text-align:center; margin-bottom:14px; }",
      ".xv-flt-vert-bar { width:4px; height:96px; border-radius:4px; background:linear-gradient(180deg,rgba(244,63,94,0.85) 0%,rgba(244,63,94,0.18) 100%); }",
      ".xv-flt-col-title { font-size:23px; font-weight:800; color:#fda4af; text-transform:uppercase; letter-spacing:0.8px; padding:4px 14px 12px 14px; border-bottom:1px solid rgba(255,255,255,0.08); margin-bottom:10px; -webkit-flex-shrink:0; flex-shrink:0; }",
      ".xv-flt-list { -webkit-box-flex:1; -webkit-flex:1; flex:1; overflow-y:auto; overflow-x:hidden; scrollbar-width:none; padding:8px 12px 18px 12px; box-sizing:border-box; }",
      ".xv-flt-list::-webkit-scrollbar { display:none; }",
      ".xv-flt-pill { width:100%; padding:14px 16px; margin-bottom:10px; border-radius:6px 16px 6px 16px; background:rgba(255,255,255,0.025); border:1px solid rgba(255,255,255,0.06); color:#cbd5e1; font-size:25px; font-weight:700; cursor:pointer; display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-align:center; -webkit-align-items:center; align-items:center; -webkit-box-pack:justify; -webkit-justify-content:space-between; justify-content:space-between; box-sizing:border-box; -webkit-transform:translateZ(0); transform:translateZ(0); -webkit-backface-visibility:hidden; backface-visibility:hidden; -webkit-transition:-webkit-transform .14s ease; transition:transform .14s ease; }",
      ".xv-flt-pill-ic { width:24px; height:24px; margin-right:13px; color:#fda4af; opacity:0.86; -webkit-flex-shrink:0; flex-shrink:0; display:-webkit-inline-box; display:inline-flex; -webkit-box-align:center; -webkit-align-items:center; align-items:center; -webkit-box-pack:center; -webkit-justify-content:center; justify-content:center; }",
      ".xv-flt-pill-ic svg { width:100%; height:100%; display:block; }",
      ".xv-flt-pill.is-selected .xv-flt-pill-ic { color:#fb7185; opacity:1; }",
      ".xv-flt-pill.is-focused .xv-flt-pill-ic { color:#ffffff; opacity:1; }",
      ".xv-flt-pill-lbl { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; -webkit-box-flex:1; -webkit-flex:1; flex:1; }",
      ".xv-flt-pill-chk { display:none; width:26px; height:26px; margin-left:8px; border-radius:4px 8px 4px 8px; background:#fb7185; color:#1f0710; font-size:16px; font-weight:800; -webkit-box-align:center; -webkit-align-items:center; align-items:center; -webkit-box-pack:center; -webkit-justify-content:center; justify-content:center; -webkit-flex-shrink:0; flex-shrink:0; }",
      ".xv-flt-pill.is-selected { background:rgba(225,29,72,0.14); border-color:rgba(251,113,133,0.34); color:#ffffff; }",
      ".xv-flt-pill.is-selected .xv-flt-pill-chk { display:-webkit-box; display:-webkit-flex; display:flex; }",
      ".xv-flt-pill.is-focused { background:linear-gradient(135deg,#9f1239 0%,#e11d48 100%); color:#ffffff; border:2px solid #ffffff; -webkit-transform:translateZ(0) scale(1.02); transform:translateZ(0) scale(1.02); box-shadow:0 6px 18px rgba(225,29,72,0.42), inset 0 1px 0 rgba(255,255,255,0.28); }",
      ".xv-flt-pill.is-selected.is-focused .xv-flt-pill-chk { background:#1f0710; color:#fda4af; }",
      ".xv-flt-res-wrap { -webkit-box-flex:1; -webkit-flex:1; flex:1; height:100%; overflow-y:auto; overflow-x:hidden; padding:16px 12px 44px 14px; box-sizing:border-box; scrollbar-width:none; }",
      ".xv-flt-res-wrap::-webkit-scrollbar { display:none; }",
      ".xv-flt-grid { display:-webkit-box; display:-webkit-flex; display:flex; -webkit-flex-wrap:wrap; flex-wrap:wrap; }",
      ".xv-fcard { position:relative; width:296px; height:430px; margin:0 20px 26px 0; border-radius:8px 18px 8px 18px; background:#10151f; overflow:hidden; cursor:pointer; box-sizing:border-box; -webkit-transform:translateZ(0); transform:translateZ(0); -webkit-backface-visibility:hidden; backface-visibility:hidden; -webkit-transition:-webkit-transform .16s ease, box-shadow .16s ease; transition:transform .16s ease, box-shadow .16s ease; }",
      ".xv-fcard .p-img { position:absolute; left:0; top:0; width:100%; height:calc(100% - 50px); object-fit:cover; background:#10151f; border-radius:8px 18px 0 0; display:block; }",
      ".xv-fcard .p-title { position:absolute; left:0; right:0; bottom:0; height:50px; padding:0 12px; font-size:24px; line-height:50px; font-weight:600; color:#e5e7eb; background:#10151f; border-radius:0 0 8px 18px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; text-align:center; }",
      ".xv-fcard.is-focused { -webkit-transform:translateZ(0) scale(1.04); transform:translateZ(0) scale(1.04); z-index:40; box-shadow:0 12px 28px rgba(0,0,0,0.72), 0 0 0 3.5px #f43f5e; }",
      ".xv-fcard.is-focused .p-title { color:#ffffff; background:#23131b; }",
      ".xv-reset-btn { background:rgba(255,255,255,0.08); border:1.5px solid rgba(255,255,255,0.16); border-radius:6px 16px 6px 16px; color:#e2e8f0; font-size:25px; font-weight:700; padding:13px 26px; cursor:pointer; display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-align:center; -webkit-align-items:center; align-items:center; }",
      ".xv-reset-btn svg { width:22px; height:22px; margin-right:10px; display:block; }",
      ".xv-reset-btn.is-focused { background:linear-gradient(135deg,#9f1239 0%,#e11d48 100%); color:#ffffff; border-color:#ffffff; border-top:3px solid #fda4af; -webkit-transform:translateZ(0) scale(1.05); transform:translateZ(0) scale(1.05); box-shadow:0 6px 20px rgba(225,29,72,0.45); }",

      /* ================================================================
       * PANTALLA DE DETALLES +18 (paleta rojo rubí suave + botón rectangular de categorías)
       * ================================================================ */
      "#xe-vip-detail { position:absolute; left:0; top:0; width:1920px; height:1080px; z-index:250; display:none; background:#0b0d12; overflow:hidden; font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display','Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif; }",
      "#xe-vip-detail.is-open { display:block; }",
      ".xv-det-topbar { position:absolute; left:0; top:0; width:1920px; height:76px; padding:0 54px; box-sizing:border-box; z-index:20; display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-align:center; -webkit-align-items:center; align-items:center; -webkit-box-pack:justify; -webkit-justify-content:space-between; justify-content:space-between; background:linear-gradient(180deg,rgba(11,13,18,0.88) 0%,rgba(11,13,18,0) 100%); }",
      ".xv-det-topbrand { display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-align:center; -webkit-align-items:center; align-items:center; }",
      ".xv-det-topbrand img { height:44px; width:auto; object-fit:contain; }",
      ".xv-det-topbrand-tag { margin-left:10px; padding:3px 10px; border-radius:6px 12px 6px 12px; background:rgba(225,29,72,0.20); border:1px solid rgba(251,113,133,0.50); color:#fda4af; font-size:16px; font-weight:800; letter-spacing:0.6px; }",
      ".xv-det-topback { width:48px; height:48px; border-radius:50%; background:rgba(255,255,255,0.12); border:1.5px solid rgba(255,255,255,0.22); color:#ffffff; font-size:28px; font-weight:700; display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-align:center; -webkit-align-items:center; align-items:center; -webkit-box-pack:center; -webkit-justify-content:center; justify-content:center; cursor:pointer; }",
      ".xv-det-topback.is-focused { background:linear-gradient(135deg,#9f1239 0%,#e11d48 100%); color:#ffffff; border-color:#ffffff; box-shadow:0 6px 20px rgba(225,29,72,0.48); -webkit-transform:translateZ(0) scale(1.08); transform:translateZ(0) scale(1.08); }",

      /* Hero superior panorámico */
      ".xv-det-hero { position:relative; width:1920px; height:674px; overflow:hidden; background:#0b0d12; }",
      ".xv-det-bg { position:absolute; right:0; top:0; width:1520px; height:674px; object-fit:cover; object-position:center 22%; opacity:0.92; }",
      ".xv-det-vignette { position:absolute; left:0; top:0; width:1920px; height:674px; background:linear-gradient(90deg,#0b0d12 0%,#0b0d12 22%,rgba(11,13,18,0.88) 42%,rgba(11,13,18,0.26) 72%,rgba(11,13,18,0.14) 100%), linear-gradient(180deg,rgba(11,13,18,0.35) 0%,rgba(11,13,18,0) 28%,rgba(11,13,18,0.72) 78%,#0b0d12 100%); }",
      ".xv-det-left { position:absolute; left:68px; bottom:46px; width:960px; z-index:10; }",
      ".xv-det-title { font-size:52px; line-height:1.12; font-weight:800; color:#ffffff; max-width:920px; max-height:122px; overflow:hidden; letter-spacing:-0.025em; text-shadow:0 3px 16px rgba(0,0,0,0.65); }",
      ".xv-det-meta { margin-top:14px; font-size:23px; line-height:30px; font-weight:600; color:#cbd5e1; }",
      ".xv-det-badges { margin-top:12px; display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-align:center; -webkit-align-items:center; align-items:center; }",
      ".xv-det-star { font-size:23px; font-weight:700; color:#f8fafc; margin-right:14px; }",
      ".xv-det-star b { color:#fbbf24; margin-right:4px; }",
      ".xv-det-hd { padding:2px 9px; border-radius:5px; border:1.5px solid rgba(255,255,255,0.65); color:#ffffff; font-size:16px; font-weight:800; letter-spacing:0.6px; margin-right:10px; }",
      ".xv-det-age { padding:2px 10px; border-radius:5px 10px 5px 10px; background:rgba(225,29,72,0.22); border:1px solid rgba(251,113,133,0.55); color:#fda4af; font-size:16px; font-weight:800; letter-spacing:0.6px; }",
      ".xv-det-btns { margin-top:26px; display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-align:center; -webkit-align-items:center; align-items:center; }",
      ".xv-det-play { height:64px; padding:0 40px; margin-right:18px; border-radius:6px 16px 6px 16px; background:#131823; border:1.5px solid rgba(251,113,133,0.34); color:#ffffff; font-size:25px; font-weight:700; display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-align:center; -webkit-align-items:center; align-items:center; cursor:pointer; box-sizing:border-box; -webkit-transition:-webkit-transform .15s ease; transition:transform .15s ease; }",
      ".xv-det-play svg { width:22px; height:22px; margin-right:12px; display:block; }",
      ".xv-det-play.is-focused { background:linear-gradient(135deg,#9f1239 0%,#e11d48 100%); border:1.5px solid #ffffff; border-top:3.5px solid #fda4af; color:#ffffff; -webkit-transform:translateZ(0) scale(1.04); transform:translateZ(0) scale(1.04); box-shadow:0 10px 28px rgba(225,29,72,0.48); }",
      ".xv-det-circle { width:64px; height:64px; margin-right:14px; border-radius:6px 16px 6px 16px; background:#131823; border:1.5px solid rgba(255,255,255,0.22); color:#ffffff; font-size:26px; font-weight:700; display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-align:center; -webkit-align-items:center; align-items:center; -webkit-box-pack:center; -webkit-justify-content:center; justify-content:center; cursor:pointer; box-sizing:border-box; -webkit-transition:-webkit-transform .15s ease; transition:transform .15s ease; }",
      ".xv-det-circle.is-focused { background:linear-gradient(135deg,#9f1239 0%,#e11d48 100%); border:1.5px solid #ffffff; border-top:3.5px solid #fda4af; color:#ffffff; -webkit-transform:translateZ(0) scale(1.06); transform:translateZ(0) scale(1.06); box-shadow:0 8px 24px rgba(225,29,72,0.45); }",
      ".xv-det-info-box { margin-top:16px; padding:14px 20px; border-radius:8px 18px 8px 18px; background:rgba(20,14,19,0.94); border:1px solid rgba(251,113,133,0.28); font-size:21px; line-height:1.45; color:#e2e8f0; max-width:860px; display:none; }",
      ".xv-det-info-box.is-open { display:block; }",

      /* Fila inferior Quizá te guste (+18) */
      ".xv-det-sim-wrap { position:absolute; left:0; top:674px; width:1920px; height:406px; padding:16px 68px 26px 68px; box-sizing:border-box; background:#0b0d12; z-index:12; display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-orient:vertical; -webkit-flex-direction:column; flex-direction:column; }",
      ".xv-det-sim-title { font-size:29px; font-weight:700; color:#f8fafc; letter-spacing:-0.015em; margin:0 0 18px 0; -webkit-flex-shrink:0; flex-shrink:0; }",
      ".xv-det-sim-track { -webkit-box-flex:1; -webkit-flex:1; flex:1; display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-align:center; -webkit-align-items:center; align-items:center; overflow-x:auto; overflow-y:hidden; padding:8px 6px 12px 6px; scrollbar-width:none; }",
      ".xv-det-sim-track::-webkit-scrollbar { display:none; }",
      ".xv-sim-card { position:relative; width:202px; height:292px; margin-right:20px; border-radius:8px 18px 8px 18px; overflow:hidden; background:#141925; -webkit-flex-shrink:0; flex-shrink:0; cursor:pointer; border:2px solid rgba(255,255,255,0.08); box-sizing:border-box; -webkit-transition:-webkit-transform .16s ease, box-shadow .16s ease; transition:transform .16s ease, box-shadow .16s ease; }",
      ".xv-sim-card:last-child { margin-right:0; }",
      ".xv-sim-card img { position:absolute; left:0; top:0; width:100%; height:100%; object-fit:cover; display:block; }",
      ".xv-sim-grad { position:absolute; left:0; right:0; bottom:0; height:118px; background:linear-gradient(180deg,rgba(11,13,18,0) 0%,rgba(11,13,18,0.88) 60%,rgba(11,13,18,0.98) 100%); }",
      ".xv-sim-info { position:absolute; left:10px; right:10px; bottom:10px; z-index:3; }",
      ".xv-sim-name { font-size:19px; font-weight:700; color:#ffffff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }",
      ".xv-sim-meta { margin-top:3px; font-size:16px; font-weight:600; color:#cbd5e1; }",
      ".xv-sim-meta b { color:#fbbf24; }",
      ".xv-sim-card.is-focused { -webkit-transform:translateZ(0) scale(1.06); transform:translateZ(0) scale(1.06); border-color:#ffffff; box-shadow:0 12px 30px rgba(0,0,0,0.85), 0 0 0 3px #f43f5e; z-index:30; }",

      /* ================================================================
       * LISTADO INTERNO DE CANALES +18 (paleta rojo rubí suave)
       * ================================================================ */
      "#xe-vip-drawer { position:fixed; left:0; top:0; width:1320px; height:1080px; z-index:9600; display:none; background:linear-gradient(90deg,rgba(16,12,16,0.92) 0%,rgba(20,14,18,0.82) 70%,rgba(20,14,18,0.42) 88%,rgba(20,14,18,0) 100%); font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display','Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif; }",
      "#xe-vip-drawer.is-open { display:block; }",
      ".xv-drw-panel { position:absolute; left:0; top:0; width:1060px; height:1080px; padding:26px 48px 36px 48px; box-sizing:border-box; display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-orient:vertical; -webkit-flex-direction:column; flex-direction:column; }",
      ".xv-drw-head { display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-align:baseline; align-items:baseline; -webkit-box-pack:justify; -webkit-justify-content:space-between; justify-content:space-between; height:64px; margin-bottom:18px; -webkit-flex-shrink:0; flex-shrink:0; }",
      ".xv-drw-title { font-size:40px; font-weight:700; letter-spacing:-0.6px; color:#f5f5f7; text-shadow:0 2px 6px rgba(0,0,0,0.7); }",
      ".xv-drw-sub { font-size:22px; font-weight:600; color:#94a3b8; }",
      ".xv-drw-sub b { color:#fb7185; }",
      ".xv-drw-list { -webkit-box-flex:1; -webkit-flex:1; flex:1; overflow-y:auto; overflow-x:hidden; padding:4px 8px 24px 0; scrollbar-width:none; }",
      ".xv-drw-list::-webkit-scrollbar { display:none; }",
      ".xv-drw-row { position:relative; width:100%; height:80px; margin-bottom:8px; padding:0 22px; border:1.5px solid transparent; border-bottom:1px solid rgba(255,255,255,0.08); background:transparent; display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-align:center; -webkit-align-items:center; align-items:center; box-sizing:border-box; cursor:pointer; -webkit-transition:-webkit-transform .14s ease; transition:transform .14s ease; }",
      ".xv-drw-row.is-current { border-radius:8px 16px 8px 16px; background:rgba(225,29,72,0.12); border:1px solid rgba(251,113,133,0.32); }",
      ".xv-drw-row.is-focused { border-radius:8px 16px 8px 16px; background:linear-gradient(90deg,rgba(159,18,57,0.88) 0%,rgba(92,14,36,0.74) 100%); border:1.5px solid #fb7185; box-shadow:inset 0 1px 0 rgba(255,255,255,0.16), 0 4px 12px rgba(0,0,0,0.36); -webkit-transform:translateZ(0) scale(1.01); transform:translateZ(0) scale(1.01); }",
      ".xv-drw-logo-box { width:72px; height:46px; margin-right:18px; -webkit-flex-shrink:0; flex-shrink:0; display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-align:center; -webkit-align-items:center; align-items:center; -webkit-box-pack:center; -webkit-justify-content:center; justify-content:center; }",
      ".xv-drw-logo { max-width:100%; max-height:100%; object-fit:contain; }",
      ".xv-drw-num { width:64px; margin-right:16px; -webkit-flex-shrink:0; flex-shrink:0; font-size:32px; line-height:44px; font-weight:600; color:#fda4af; font-variant-numeric:tabular-nums; text-shadow:0 1px 3px rgba(0,0,0,0.7); }",
      ".xv-drw-name { -webkit-box-flex:1; -webkit-flex:1; flex:1; min-width:0; font-size:31px; line-height:42px; font-weight:500; color:#f5f5f7; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; text-shadow:0 1px 3px rgba(0,0,0,0.7); }",
      ".xv-drw-row.is-focused .xv-drw-name, .xv-drw-row.is-current .xv-drw-name { color:#ffffff; font-weight:600; }",
      ".xv-drw-now { display:-webkit-inline-box; display:inline-flex; -webkit-box-align:center; -webkit-align-items:center; align-items:center; padding:5px 12px; margin-left:14px; border-radius:999px; background:rgba(225,29,72,0.18); border:1px solid rgba(251,113,133,0.42); color:#fda4af; font-size:16px; font-weight:700; letter-spacing:0.5px; -webkit-flex-shrink:0; flex-shrink:0; }",
      ".xv-drw-dot { display:inline-block; width:8px; height:8px; border-radius:50%; background:#f43f5e; margin-right:7px; }",

      /* Pantalla de bloqueo para usuarios no donadores (paleta oscuro + rojo rubí suave) */
      ".xv-lock-wrap { width:1920px; height:1080px; display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-align:center; -webkit-align-items:center; align-items:center; -webkit-box-pack:center; -webkit-justify-content:center; justify-content:center; padding:60px; box-sizing:border-box; }",
      ".xv-lock-card { width:1460px; padding:48px 54px; border-radius:14px 28px 14px 28px; background:linear-gradient(155deg,#1f141a 0%,#120e14 60%,#0c0b10 100%); border:1.5px solid rgba(251,113,133,0.28); box-shadow:0 28px 80px rgba(0,0,0,0.78); display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-align:center; -webkit-align-items:center; align-items:center; -webkit-box-pack:justify; -webkit-justify-content:space-between; justify-content:space-between; box-sizing:border-box; }",
      ".xv-lock-left { width:690px; padding-right:38px; box-sizing:border-box; }",
      ".xv-lock-qrs { display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-align:stretch; align-items:stretch; -webkit-flex-shrink:0; flex-shrink:0; }",
      ".xv-lock-qr-card { width:304px; padding:22px 20px 20px 20px; margin-right:20px; border-radius:10px 22px 10px 22px; background:rgba(255,255,255,0.04); border:1.5px solid rgba(255,255,255,0.12); text-align:center; box-sizing:border-box; }",
      ".xv-lock-qr-card:last-child { margin-right:0; }",
      ".xv-lock-qr-card.is-tg { border-color:rgba(56,189,248,0.42); background:linear-gradient(180deg,rgba(56,189,248,0.10) 0%,rgba(255,255,255,0.03) 100%); }",
      ".xv-lock-qr-card.is-kofi { border-color:rgba(251,191,36,0.42); background:linear-gradient(180deg,rgba(245,158,11,0.10) 0%,rgba(255,255,255,0.03) 100%); }",
      ".xv-lock-qr-pill { display:inline-block; padding:4px 12px; border-radius:5px 10px 5px 10px; font-size:15px; font-weight:800; letter-spacing:0.6px; text-transform:uppercase; margin-bottom:14px; }",
      ".xv-lock-qr-card.is-tg .xv-lock-qr-pill { background:rgba(56,189,248,0.20); color:#7dd3fc; }",
      ".xv-lock-qr-card.is-kofi .xv-lock-qr-pill { background:rgba(245,158,11,0.22); color:#fde68a; }",
      ".xv-lock-qr-frame { width:228px; height:228px; margin:0 auto 14px auto; padding:12px; border-radius:14px; background:#ffffff; box-sizing:border-box; display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-align:center; -webkit-align-items:center; align-items:center; -webkit-box-pack:center; -webkit-justify-content:center; justify-content:center; }",
      ".xv-lock-qr-frame img { width:100%; height:100%; object-fit:contain; display:block; }",
      ".xv-lock-qr-name { font-size:23px; font-weight:800; color:#ffffff; margin-bottom:4px; }",
      ".xv-lock-qr-sub { font-size:18px; font-weight:600; color:#cbd5e1; }",
      ".xv-lock-actions { display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-align:center; -webkit-align-items:center; align-items:center; margin-top:6px; }",
      ".xv-lock-btn { margin-right:16px; }",
      ".xv-lock-badge { display:inline-block; padding:8px 18px; border-radius:6px 14px 6px 14px; background:rgba(245,158,11,0.22); border:1px solid rgba(251,191,36,0.48); color:#fde68a; font-size:19px; font-weight:800; letter-spacing:1.2px; text-transform:uppercase; margin-bottom:20px; }",
      ".xv-lock-title { font-size:44px; font-weight:800; color:#ffffff; margin:0 0 18px 0; line-height:1.15; letter-spacing:-0.02em; }",
      ".xv-lock-desc { font-size:25px; color:#e2e8f0; line-height:1.55; margin:0 0 26px 0; }",
      ".xv-lock-box { padding:24px 28px; border-radius:8px 18px 8px 18px; background:rgba(255,255,255,0.04); border:1px solid rgba(251,113,133,0.18); margin-bottom:26px; }",
      ".xv-lock-box-title { font-size:20px; font-weight:800; color:#fb7185; text-transform:uppercase; letter-spacing:1px; margin-bottom:10px; }",
      ".xv-lock-box-text { font-size:23px; color:#f1f5f9; line-height:1.5; }",
      ".xv-lock-err { font-size:21px; color:#fca5a5; margin-bottom:18px; }",
      ".xv-lock-btn { display:inline-block; padding:16px 34px; border-radius:6px 16px 6px 16px; background:rgba(255,255,255,0.10); border:1.5px solid rgba(251,113,133,0.28); color:#ffffff; font-size:23px; font-weight:800; cursor:pointer; }",
      ".xv-lock-btn.is-focused { background:linear-gradient(135deg,#9f1239 0%,#e11d48 100%); border-color:#ffffff; border-top:3px solid #fda4af; -webkit-transform:translateZ(0) scale(1.05); transform:translateZ(0) scale(1.05); box-shadow:0 8px 24px rgba(225,29,72,0.45); }",

      /* Modal paso a paso para enviar captura de donación Ko-fi al bot de Telegram */
      ".xv-don-modal-bg { position:fixed; left:0; top:0; width:1920px; height:1080px; z-index:90; background:rgba(6,8,13,0.86); display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-align:center; -webkit-align-items:center; align-items:center; -webkit-box-pack:center; -webkit-justify-content:center; justify-content:center; padding:60px; box-sizing:border-box; }",
      ".xv-don-modal { width:1320px; padding:48px 54px; border-radius:14px 28px 14px 28px; background:linear-gradient(155deg,#181c28 0%,#10131c 62%,#0a0c12 100%); border:1.5px solid rgba(56,189,248,0.42); box-shadow:0 32px 90px rgba(0,0,0,0.88); display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-align:center; -webkit-align-items:center; align-items:center; -webkit-box-pack:justify; -webkit-justify-content:space-between; justify-content:space-between; box-sizing:border-box; }",
      ".xv-don-left { width:770px; padding-right:42px; box-sizing:border-box; }",
      ".xv-don-title { font-size:40px; font-weight:800; color:#ffffff; margin:0 0 14px 0; line-height:1.15; letter-spacing:-0.02em; }",
      ".xv-don-sub { font-size:22px; color:#cbd5e1; line-height:1.5; margin:0 0 26px 0; }",
      ".xv-don-steps { margin:0 0 30px 0; }",
      ".xv-don-step { display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-align:flex-start; align-items:flex-start; margin-bottom:16px; padding:14px 18px; border-radius:8px 16px 8px 16px; background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.08); }",
      ".xv-don-step:last-child { margin-bottom:0; }",
      ".xv-don-step-num { width:36px; height:36px; border-radius:50%; background:rgba(56,189,248,0.22); border:1.5px solid rgba(56,189,248,0.55); color:#7dd3fc; font-size:20px; font-weight:800; line-height:34px; text-align:center; -webkit-flex-shrink:0; flex-shrink:0; margin-right:16px; }",
      ".xv-don-step-txt { font-size:21px; color:#f1f5f9; line-height:1.45; }",
      ".xv-don-step-txt b { color:#fde68a; font-weight:800; }",
      ".xv-don-qr-col { width:380px; padding:28px 24px 24px 24px; border-radius:12px 24px 12px 24px; background:linear-gradient(180deg,rgba(56,189,248,0.12) 0%,rgba(255,255,255,0.03) 100%); border:1.5px solid rgba(56,189,248,0.48); text-align:center; box-sizing:border-box; -webkit-flex-shrink:0; flex-shrink:0; }",
      ".xv-don-qr-pill { display:inline-block; padding:5px 14px; border-radius:5px 10px 5px 10px; background:rgba(56,189,248,0.22); color:#7dd3fc; font-size:15px; font-weight:800; letter-spacing:0.8px; text-transform:uppercase; margin-bottom:16px; }",
      ".xv-don-qr-frame { width:276px; height:276px; margin:0 auto 16px auto; padding:14px; border-radius:16px; background:#ffffff; box-sizing:border-box; display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-align:center; -webkit-align-items:center; align-items:center; -webkit-box-pack:center; -webkit-justify-content:center; justify-content:center; }",
      ".xv-don-qr-frame img { width:100%; height:100%; object-fit:contain; display:block; }",
      ".xv-don-qr-handle { font-size:24px; font-weight:800; color:#ffffff; margin-bottom:6px; }",
      ".xv-don-qr-sub { font-size:18px; font-weight:600; color:#cbd5e1; }",

      /* ================================================================
       * CONTROL PARENTAL Y PANTALLA DE PIN +18 (Rojo rubí suave, 10-foot TV)
       * ================================================================ */
      ".xv-pin-wrap { width:1920px; height:1080px; display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-align:center; -webkit-align-items:center; align-items:center; -webkit-box-pack:center; -webkit-justify-content:center; justify-content:center; padding:60px; box-sizing:border-box; background:radial-gradient(circle at 22% 24%,rgba(159,18,57,0.20) 0%,rgba(11,13,18,0.96) 55%,#0b0d12 100%); }",
      ".xv-pin-card { width:1200px; padding:50px 58px; border-radius:14px 28px 14px 28px; background:linear-gradient(155deg,#1d1419 0%,#120f15 58%,#0d0c11 100%); border:1.5px solid rgba(251,113,133,0.30); box-shadow:0 30px 90px rgba(0,0,0,0.82); display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-align:center; -webkit-align-items:center; align-items:center; -webkit-box-pack:justify; -webkit-justify-content:space-between; justify-content:space-between; box-sizing:border-box; }",
      ".xv-pin-left { width:620px; padding-right:42px; box-sizing:border-box; }",
      ".xv-pin-badge { display:-webkit-inline-box; display:inline-flex; -webkit-box-align:center; -webkit-align-items:center; align-items:center; padding:7px 16px; border-radius:6px 14px 6px 14px; background:rgba(225,29,72,0.18); border:1px solid rgba(251,113,133,0.48); color:#fda4af; font-size:18px; font-weight:800; letter-spacing:1.2px; text-transform:uppercase; margin-bottom:18px; }",
      ".xv-pin-badge svg { width:20px; height:20px; margin-right:9px; display:block; }",
      ".xv-pin-title { font-size:44px; font-weight:800; color:#ffffff; margin:0 0 12px 0; line-height:1.14; letter-spacing:-0.02em; }",
      ".xv-pin-sub { font-size:23px; color:#cbd5e1; line-height:1.45; margin:0 0 28px 0; }",
      ".xv-pin-steps { display:-webkit-box; display:-webkit-flex; display:flex; margin-bottom:22px; }",
      ".xv-pin-step { padding:5px 14px; margin-right:10px; border-radius:6px 12px 6px 12px; background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.10); color:#94a3b8; font-size:17px; font-weight:700; }",
      ".xv-pin-step.is-now { background:rgba(225,29,72,0.22); border-color:rgba(251,113,133,0.65); color:#ffffff; }",
      ".xv-pin-step.is-done { background:rgba(16,185,129,0.16); border-color:rgba(52,211,153,0.45); color:#6ee7b7; }",
      ".xv-pin-boxes { display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-align:center; -webkit-align-items:center; align-items:center; margin-bottom:22px; }",
      ".xv-pin-box { width:92px; height:98px; margin-right:18px; border-radius:8px 18px 8px 18px; background:rgba(255,255,255,0.05); border:2px solid rgba(255,255,255,0.16); display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-align:center; -webkit-align-items:center; align-items:center; -webkit-box-pack:center; -webkit-justify-content:center; justify-content:center; font-size:42px; font-weight:800; color:#ffffff; box-sizing:border-box; }",
      ".xv-pin-box:last-child { margin-right:0; }",
      ".xv-pin-box.is-current { border-color:#f43f5e; background:rgba(225,29,72,0.12); box-shadow:0 0 20px rgba(225,29,72,0.28); }",
      ".xv-pin-box.is-filled { border-color:rgba(251,113,133,0.65); background:rgba(225,29,72,0.18); }",
      ".xv-pin-box.is-error { border-color:#ef4444; background:rgba(239,68,68,0.22); }",
      ".xv-pin-dot { width:22px; height:22px; border-radius:50%; background:#ffffff; box-shadow:0 0 12px rgba(253,164,175,0.85); }",
      ".xv-pin-msg { min-height:32px; font-size:21px; font-weight:600; color:#fda4af; margin-bottom:16px; }",
      ".xv-pin-msg.is-ok { color:#6ee7b7; }",
      ".xv-pin-hint { padding:12px 18px; border-radius:8px 16px 8px 16px; background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.10); font-size:19px; color:#94a3b8; line-height:1.4; margin-bottom:22px; }",
      ".xv-pin-hint b { color:#fda4af; }",
      ".xv-pin-cancel { display:inline-block; padding:14px 32px; border-radius:6px 16px 6px 16px; background:rgba(255,255,255,0.08); border:1.5px solid rgba(255,255,255,0.18); color:#e2e8f0; font-size:22px; font-weight:700; cursor:pointer; }",
      ".xv-pin-cancel.is-focused { background:linear-gradient(135deg,#9f1239 0%,#e11d48 100%); color:#ffffff; border-color:#ffffff; border-top:3px solid #fda4af; -webkit-transform:translateZ(0) scale(1.04); transform:translateZ(0) scale(1.04); box-shadow:0 8px 22px rgba(225,29,72,0.45); }",

      /* Teclado numérico 3x4 para TV */
      ".xv-pin-pad { width:380px; -webkit-flex-shrink:0; flex-shrink:0; }",
      ".xv-pin-row { display:-webkit-box; display:-webkit-flex; display:flex; margin-bottom:14px; }",
      ".xv-pin-row:last-child { margin-bottom:0; }",
      ".xv-pin-key { width:116px; height:78px; margin-right:14px; border-radius:6px 16px 6px 16px; background:rgba(255,255,255,0.07); border:1.5px solid rgba(255,255,255,0.14); color:#ffffff; font-size:32px; font-weight:800; display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-align:center; -webkit-align-items:center; align-items:center; -webkit-box-pack:center; -webkit-justify-content:center; justify-content:center; cursor:pointer; box-sizing:border-box; -webkit-transition:-webkit-transform .12s ease; transition:transform .12s ease; }",
      ".xv-pin-key:last-child { margin-right:0; }",
      ".xv-pin-key.is-fn { font-size:24px; color:#fda4af; background:rgba(225,29,72,0.12); border-color:rgba(251,113,133,0.28); }",
      ".xv-pin-key.is-focused { background:linear-gradient(135deg,#9f1239 0%,#e11d48 100%) !important; color:#ffffff !important; border:1.5px solid #ffffff !important; border-top:3.5px solid #fda4af !important; -webkit-transform:translateZ(0) scale(1.06); transform:translateZ(0) scale(1.06); box-shadow:0 8px 24px rgba(225,29,72,0.48); }",

      /* Panel de Control Parental dentro de Configuración */
      ".xv-par-wrap { position:relative; width:100%; max-width:1180px; padding:12px 0 0 0; box-sizing:border-box; font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display','Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif; }",
      ".xv-par-card { width:100%; padding:42px 46px; border-radius:14px 28px 14px 28px; background:linear-gradient(155deg,#20151b 0%,#141016 55%,#0e0c11 100%); border:1.5px solid rgba(251,113,133,0.28); box-sizing:border-box; box-shadow:0 22px 54px rgba(0,0,0,0.55); }",
      ".xv-par-stats { display:-webkit-box; display:-webkit-flex; display:flex; width:100%; margin:0 0 32px 0; box-sizing:border-box; }",
      ".xv-par-stat { -webkit-box-flex:1; -webkit-flex:1; flex:1; padding:22px 26px; margin-right:18px; border-radius:10px 20px 10px 20px; background:rgba(255,255,255,0.04); border:1.5px solid rgba(255,255,255,0.10); border-top:3px solid #e11d48; box-sizing:border-box; }",
      ".xv-par-stat:last-child { margin-right:0; border-top-color:#fb7185; }",
      ".xv-par-stat-k { font-size:17px; font-weight:800; letter-spacing:1.1px; text-transform:uppercase; color:#fda4af; margin-bottom:8px; }",
      ".xv-par-stat-v { font-size:27px; font-weight:800; color:#ffffff; margin-bottom:6px; }",
      ".xv-par-stat-s { font-size:19px; color:#94a3b8; line-height:1.35; }",
      ".xv-par-actions { display:-webkit-box; display:-webkit-flex; display:flex; -webkit-flex-wrap:wrap; flex-wrap:wrap; -webkit-box-align:center; -webkit-align-items:center; align-items:center; }",
      ".xv-par-btn { display:inline-block; padding:18px 34px; margin-right:18px; margin-bottom:12px; border-radius:6px 16px 6px 16px; background:rgba(255,255,255,0.08); border:1.5px solid rgba(251,113,133,0.30); color:#ffffff; font-size:24px; font-weight:800; cursor:pointer; -webkit-transition:-webkit-transform .15s ease; transition:transform .15s ease; }",
      ".xv-par-btn.is-focused { background:linear-gradient(135deg,#9f1239 0%,#e11d48 100%) !important; color:#ffffff !important; border:1.5px solid #ffffff !important; border-top:3.5px solid #fda4af !important; outline:none !important; -webkit-transform:translateZ(0) scale(1.04); transform:translateZ(0) scale(1.04); box-shadow:0 8px 26px rgba(225,29,72,0.52) !important; }",
      ".xv-par-modes-box { margin-top:22px; width:100%; padding:26px 32px; border-radius:12px 24px 12px 24px; background:rgba(16,18,26,0.92); border:1.5px solid rgba(255,255,255,0.10); box-sizing:border-box; }",
      ".xv-par-modes-head { font-size:19px; font-weight:800; letter-spacing:1px; text-transform:uppercase; color:#fda4af; margin-bottom:16px; }",
      ".xv-par-modes-grid { display:-webkit-box; display:-webkit-flex; display:flex; width:100%; box-sizing:border-box; }",
      ".xv-par-mode-item { -webkit-box-flex:1; -webkit-flex:1; flex:1; padding:18px 22px; margin-right:18px; border-radius:8px 18px 8px 18px; background:rgba(255,255,255,0.03); border:1.5px solid rgba(255,255,255,0.08); box-sizing:border-box; }",
      ".xv-par-mode-item:last-child { margin-right:0; }",
      ".xv-par-mode-item.is-on { background:rgba(225,29,72,0.12); border-color:rgba(251,113,133,0.48); }",
      ".xv-par-mode-top { display:-webkit-box; display:-webkit-flex; display:flex; -webkit-box-align:center; -webkit-align-items:center; align-items:center; -webkit-box-pack:justify; -webkit-justify-content:space-between; justify-content:space-between; margin-bottom:8px; }",
      ".xv-par-mode-name { font-size:22px; font-weight:800; color:#ffffff; }",
      ".xv-par-mode-pill { padding:3px 10px; border-radius:5px 10px 5px 10px; background:linear-gradient(135deg,#9f1239 0%,#e11d48 100%); color:#ffffff; font-size:14px; font-weight:800; letter-spacing:0.6px; }",
      ".xv-par-mode-desc { font-size:19px; line-height:1.45; color:#cbd5e1; }",

      ".xv-empty { padding:80px 30px; text-align:center; font-size:26px; color:#94a3b8; width:100%; }"
    ].join("\n");
    d.head.appendChild(st);
  }

  function ensureRoot() {
    injectStyles();
    if (_rootEl && _rootEl.parentNode) return _rootEl;
    _rootEl = el("div", "");
    _rootEl.id = "xe-vip-root";
    var parent = d.getElementById("app") || d.body;
    parent.appendChild(_rootEl);
    return _rootEl;
  }

  function syncSidebarState(target) {
    if (!_tabsEl || !_sidebarBgEl) return;
    var inTabs = !!(target && _tabsEl.contains(target));
    _tabsEl.classList.toggle("is-collapsed", !inTabs);
    _sidebarBgEl.classList.toggle("is-on", inTabs);
  }

  function setFocus(target) {
    if (!target) return;
    if (_focusEl && _focusEl !== target) _focusEl.classList.remove("is-focused");
    _focusEl = target;
    _focusEl.classList.add("is-focused");
    if (!_detailOpen) {
      syncSidebarState(target);
      var fltCard = d.getElementById("xv-flt-card");
      if (fltCard) {
        var inRes = !!(target.closest && target.closest(".xv-flt-res-wrap"));
        var inCard = fltCard.contains(target);
        if (inRes) fltCard.classList.add("is-collapsed");
        else if (inCard) fltCard.classList.remove("is-collapsed");
      }
    }
    try {
      var scrollParent = target.closest ? target.closest(".xv-scroll, .xv-flt-list, .xv-flt-res-wrap") : null;
      if (scrollParent) {
        var r = target.getBoundingClientRect();
        var pr = scrollParent.getBoundingClientRect();
        if (r.top < pr.top + 18) scrollParent.scrollTop = Math.max(0, scrollParent.scrollTop - (pr.top + 28 - r.top));
        else if (r.bottom > pr.bottom - 18) scrollParent.scrollTop += (r.bottom - pr.bottom + 36);
      }
      var hTrack = target.closest ? target.closest(".xv-det-sim-track") : null;
      if (hTrack) {
        var hr = target.getBoundingClientRect();
        var hpr = hTrack.getBoundingClientRect();
        if (hr.left < hpr.left + 20) hTrack.scrollLeft = Math.max(0, hTrack.scrollLeft - (hpr.left + 32 - hr.left));
        else if (hr.right > hpr.right - 20) hTrack.scrollLeft += (hr.right - hpr.right + 40);
      }
      /* Scroll infinito automático al acercarse a las últimas 2 filas de pósters */
      if (!_detailOpen && target && target.classList) {
        var isMainCard = target.classList.contains("xv-card");
        var isFltCard = target.classList.contains("xv-fcard");
        if (isMainCard || isFltCard) {
          var parentGrid = target.parentNode;
          if (parentGrid && parentGrid.children && parentGrid.children.length) {
            var cIdx = -1;
            for (var ci = 0; ci < parentGrid.children.length; ci++) {
              if (parentGrid.children[ci] === target) { cIdx = ci; break; }
            }
            if (cIdx >= 0 && (parentGrid.children.length - cIdx) <= 10) {
              if (isMainCard && (_activeTab === "movies" || _activeTab === "anime")) {
                var stM = _state[_activeTab];
                if (stM && stM.hasMore && !stM.loading) {
                  loadVodPage(_activeTab, _activeTab === "anime" ? ADULT_ANIME_COL : ADULT_MOVIES_COL, false);
                }
              } else if (isFltCard && _activeTab === "filters") {
                var stF = _state.filters;
                if (stF && stF.hasMore && !stF.loading) {
                  loadVodPage("filters", _activeFilterId, false);
                }
              }
            }
          }
        }
      }
    } catch (_) {}
  }

  function getFocusableList() {
    if (!_rootEl) return [];
    var scope = (_donateModalOpen && _donateModalEl) ? _donateModalEl : ((_detailOpen && _detailEl) ? _detailEl : _rootEl);
    var nodes = scope.querySelectorAll(".xv-focusable");
    var out = [];
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (!n || n.offsetParent === null) continue;
      if (!_detailOpen && _detailEl && _detailEl.contains(n)) continue;
      var rect = n.getBoundingClientRect();
      if (rect.width > 1 && rect.height > 1) out.push(n);
    }
    return out;
  }

  function moveFocus(dir) {
    var list = getFocusableList();
    if (!list.length) return;
    if (!_focusEl || list.indexOf(_focusEl) < 0) {
      setFocus(list[0]);
      return;
    }

    // Si estamos en la barra lateral izquierda: arriba/abajo solo dentro de la barra; derecha salta al contenido
    if (!_detailOpen && _tabsEl && _tabsEl.contains(_focusEl)) {
      var tabNodes = _tabsEl.querySelectorAll(".xv-focusable");
      var tabIdx = -1;
      for (var t = 0; t < tabNodes.length; t++) if (tabNodes[t] === _focusEl) tabIdx = t;
      if (dir === "up" && tabIdx > 0) { setFocus(tabNodes[tabIdx - 1]); return; }
      if (dir === "down" && tabIdx < tabNodes.length - 1) { setFocus(tabNodes[tabIdx + 1]); return; }
      if (dir === "right" && _pagesEl) {
        var firstContent = _pagesEl.querySelector(".xv-focusable");
        if (firstContent) { setFocus(firstContent); return; }
      }
      return;
    }

    // En Filtros +18: si el panel está cerrado y el usuario presiona Izquierda desde la primera columna de pósters, reabrir categorías
    if (!_detailOpen && dir === "left" && _focusEl && _focusEl.closest && _focusEl.closest(".xv-flt-res-wrap")) {
      var fltCardCheck = d.getElementById("xv-flt-card");
      if (fltCardCheck && fltCardCheck.classList.contains("is-collapsed")) {
        var curRectL = _focusEl.getBoundingClientRect();
        var resCards = _focusEl.closest(".xv-flt-res-wrap").querySelectorAll(".xv-focusable");
        var hasLeftCard = false;
        for (var lc = 0; lc < resCards.length; lc++) {
          if (resCards[lc] === _focusEl) continue;
          var lr = resCards[lc].getBoundingClientRect();
          if (lr.right <= curRectL.left + 8 && lr.bottom > curRectL.top + 4 && lr.top < curRectL.bottom - 4) {
            hasLeftCard = true;
            break;
          }
        }
        if (!hasLeftCard) {
          fltCardCheck.classList.remove("is-collapsed");
          var selPillNow = fltCardCheck.querySelector(".xv-flt-pill.is-selected") || fltCardCheck.querySelector(".xv-flt-pill");
          if (selPillNow) { setFocus(selPillNow); return; }
        }
      }
    }

    var cur = _focusEl.getBoundingClientRect();
    var cx = cur.left + cur.width / 2;
    var cy = cur.top + cur.height / 2;
    var best = null;
    var bestScore = 1e9;
    var inPages = !!(!_detailOpen && _pagesEl && _pagesEl.contains(_focusEl));

    for (var i = 0; i < list.length; i++) {
      var elItem = list[i];
      if (elItem === _focusEl) continue;
      // Desde el contenido solo se puede entrar a la barra lateral yendo hacia la izquierda
      if (inPages && _tabsEl && _tabsEl.contains(elItem) && dir !== "left") continue;
      var r = elItem.getBoundingClientRect();
      var dx = (r.left + r.width / 2) - cx;
      var dy = (r.top + r.height / 2) - cy;
      var primary = 0, ortho = 0, overlap = false;
      if (dir === "left") {
        if (dx > -6) continue;
        primary = Math.max(0, cur.left - r.right);
        ortho = Math.abs(dy);
        overlap = r.bottom > cur.top + 4 && r.top < cur.bottom - 4;
      } else if (dir === "right") {
        if (dx < 6) continue;
        primary = Math.max(0, r.left - cur.right);
        ortho = Math.abs(dy);
        overlap = r.bottom > cur.top + 4 && r.top < cur.bottom - 4;
      } else if (dir === "up") {
        if (dy > -6) continue;
        primary = Math.max(0, cur.top - r.bottom);
        ortho = Math.abs(dx);
        overlap = r.right > cur.left + 4 && r.left < cur.right - 4;
      } else if (dir === "down") {
        if (dy < 6) continue;
        primary = Math.max(0, r.top - cur.bottom);
        ortho = Math.abs(dx);
        overlap = r.right > cur.left + 4 && r.left < cur.right - 4;
      }
      var score = primary + ortho * 2.2 + (overlap ? 0 : 420);
      if (score < bestScore) {
        bestScore = score;
        best = elItem;
      }
    }

    if (best) {
      setFocus(best);
    } else if (dir === "left" && inPages) {
      // Si estamos en la cuadrícula de resultados de Filtros +18, reabrir el panel de categorías (igual a Xuper normal)
      var fltCardLeft = d.getElementById("xv-flt-card");
      if (fltCardLeft && _focusEl && _focusEl.closest && _focusEl.closest(".xv-flt-res-wrap")) {
        fltCardLeft.classList.remove("is-collapsed");
        var selPill = fltCardLeft.querySelector(".xv-flt-pill.is-selected") || fltCardLeft.querySelector(".xv-flt-pill");
        if (selPill) { setFocus(selPill); return; }
      }
      // Volver a la pestaña activa en la barra lateral izquierda
      if (_tabsEl) {
        var selTab = _tabsEl.querySelector(".xv-tab-item.is-selected") || _tabsEl.querySelector(".xv-tab-item");
        if (selTab) setFocus(selTab);
      }
    }
  }

  function closeDonateProofModal() {
    if (_donateModalEl && _donateModalEl.parentNode) {
      _donateModalEl.parentNode.removeChild(_donateModalEl);
    }
    _donateModalEl = null;
    _donateModalOpen = false;
    if (_savedDonateFocus && _savedDonateFocus.parentNode) {
      setFocus(_savedDonateFocus);
    }
    _savedDonateFocus = null;
  }

  function openDonateProofModal(returnFocusEl) {
    if (!_rootEl) return;
    closeDonateProofModal();
    _savedDonateFocus = returnFocusEl || _focusEl;

    var bg = el("div", "xv-don-modal-bg");
    var modal = el("div", "xv-don-modal");

    var left = el("div", "xv-don-left");
    left.appendChild(el("div", "xv-lock-badge", "Activar acceso · Donación Ko-fi"));
    left.appendChild(el("h2", "xv-don-title", "Envía la captura de tu donación"));
    left.appendChild(el("p", "xv-don-sub", "Si realizaste tu donación por Ko-fi (a partir de $1 USD), sigue estos 3 pasos para que activemos tu cuenta de donador:"));

    var steps = el("div", "xv-don-steps");
    var stepData = [
      "Toma una <b>captura de pantalla</b> de tu comprobante de donación en Ko-fi.",
      "Escanea el <b>código QR de la derecha</b> con tu celular para abrir el bot <b>@donacion_eclextv_bot</b> en Telegram.",
      "Envía tu captura en el bot para verificar tu apoyo y <b>activar el acceso de donador</b> en tus televisores vinculados."
    ];
    for (var s = 0; s < stepData.length; s++) {
      var row = el("div", "xv-don-step");
      row.appendChild(el("div", "xv-don-step-num", String(s + 1)));
      var txt = el("div", "xv-don-step-txt");
      txt.innerHTML = stepData[s];
      row.appendChild(txt);
      steps.appendChild(row);
    }
    left.appendChild(steps);

    var backBtn = el("div", "xv-lock-btn xv-focusable", "Entendido · Volver");
    backBtn._activate = function () { closeDonateProofModal(); };
    backBtn.onclick = backBtn._activate;
    left.appendChild(backBtn);
    modal.appendChild(left);

    var qrCol = el("div", "xv-don-qr-col");
    qrCol.appendChild(el("div", "xv-don-qr-pill", "Telegram · Bot de validación"));
    var qrFrame = el("div", "xv-don-qr-frame");
    var qrImg = d.createElement("img");
    qrImg.src = QR_DONACION_BOT_DATA_URI;
    qrImg.alt = "QR @donacion_eclextv_bot";
    qrFrame.appendChild(qrImg);
    qrCol.appendChild(qrFrame);
    qrCol.appendChild(el("div", "xv-don-qr-handle", "@donacion_eclextv_bot"));
    qrCol.appendChild(el("div", "xv-don-qr-sub", "Escanea con tu celular y envía la captura"));
    modal.appendChild(qrCol);

    bg.appendChild(modal);
    _rootEl.appendChild(bg);
    _donateModalEl = bg;
    _donateModalOpen = true;
    setFocus(backBtn);
  }

  /* ========================================================================
   * PANTALLA DE BLOQUEO (NO DONADOR)
   * ======================================================================== */
  function renderLockedGate(extraMsg) {
    var root = ensureRoot();
    clearEl(root);
    _tabsEl = null;
    _sidebarBgEl = null;
    _pagesEl = null;
    _detailEl = null;
    _detailOpen = false;
    _donateModalEl = null;
    _donateModalOpen = false;

    var wrap = el("div", "xv-lock-wrap");
    var card = el("div", "xv-lock-card");
    var left = el("div", "xv-lock-left");
    left.appendChild(el("div", "xv-lock-badge", "Acceso Exclusivo Donadores"));
    left.appendChild(el("h1", "xv-lock-title", "Contenido exclusivo para donadores"));
    left.appendChild(el("p", "xv-lock-desc", "Esta sección está reservada únicamente para personas que apoyan el proyecto y ayudan a mantener los servidores en funcionamiento."));

    var box = el("div", "xv-lock-box");
    box.appendChild(el("div", "xv-lock-box-title", "¿Cómo apoyar y activar tu acceso?"));
    box.appendChild(el("div", "xv-lock-box-text", "Las donaciones son a partir de $1 USD en Ko-fi o 100 Estrellas en Telegram. Si donas por Ko-fi, manda la captura de tu comprobante a @donacion_eclextv_bot pulsando «Ya doné · Enviar captura»."));
    left.appendChild(box);

    if (extraMsg) left.appendChild(el("div", "xv-lock-err", extraMsg));

    var acts = el("div", "xv-lock-actions");
    var donateBtn = el("div", "xv-lock-btn xv-focusable", "Ya doné · Enviar captura");
    donateBtn._activate = function () {
      openDonateProofModal(donateBtn);
    };
    donateBtn.onclick = donateBtn._activate;
    acts.appendChild(donateBtn);

    var closeBtn = el("div", "xv-lock-btn xv-focusable", "Volver a Configuración");
    closeBtn._activate = function () { close(); };
    closeBtn.onclick = closeBtn._activate;
    acts.appendChild(closeBtn);
    left.appendChild(acts);
    card.appendChild(left);

    var qrs = el("div", "xv-lock-qrs");

    var tgCard = el("div", "xv-lock-qr-card is-tg");
    tgCard.appendChild(el("div", "xv-lock-qr-pill", "Telegram · Estrellas"));
    var tgFrame = el("div", "xv-lock-qr-frame");
    var tgImg = d.createElement("img");
    tgImg.src = QR_TG_DONAR_DATA_URI;
    tgImg.alt = "QR Telegram Donar";
    tgFrame.appendChild(tgImg);
    tgCard.appendChild(tgFrame);
    tgCard.appendChild(el("div", "xv-lock-qr-name", "Donar en Telegram"));
    tgCard.appendChild(el("div", "xv-lock-qr-sub", "A partir de 100 Estrellas"));
    qrs.appendChild(tgCard);

    var kofiCard = el("div", "xv-lock-qr-card is-kofi");
    kofiCard.appendChild(el("div", "xv-lock-qr-pill", "Ko-fi · Apoyo directo"));
    var kofiFrame = el("div", "xv-lock-qr-frame");
    var kofiImg = d.createElement("img");
    kofiImg.src = "media/ui/settings/qr_kofi.png";
    kofiImg.alt = "QR Ko-fi";
    kofiFrame.appendChild(kofiImg);
    kofiCard.appendChild(kofiFrame);
    kofiCard.appendChild(el("div", "xv-lock-qr-name", "Donar en Ko-fi"));
    kofiCard.appendChild(el("div", "xv-lock-qr-sub", "A partir de $1 USD"));
    qrs.appendChild(kofiCard);

    card.appendChild(qrs);
    wrap.appendChild(card);
    root.appendChild(wrap);
    setFocus(donateBtn);
  }

  /* ========================================================================
   * SHELL PRINCIPAL (Réplica de #screen-home con barra lateral izquierda)
   * ======================================================================== */
  function renderUnlockedShell() {
    var root = ensureRoot();
    clearEl(root);
    _detailOpen = false;
    _detailItem = null;

    // Logo superior izquierdo igual a .home-brand-logo
    var brand = el("div", "xv-brand");
    var bImg = d.createElement("img");
    bImg.src = "media/ui/common/eclex_logo.png";
    bImg.alt = "ECLEX TV";
    brand.appendChild(bImg);
    brand.appendChild(el("span", "xv-brand-pill", "+18"));
    root.appendChild(brand);

    // Área de páginas a la derecha
    _pagesEl = el("div", "xv-pages");
    root.appendChild(_pagesEl);

    // Fondo degradado de la barra lateral
    _sidebarBgEl = el("div", "xv-sidebar-bg");
    root.appendChild(_sidebarBgEl);

    // Barra lateral izquierda retráctil (.xv-tabs)
    _tabsEl = el("div", "xv-tabs is-collapsed");
    var tabsDef = [
      { id: "live", label: "En Vivo", icon: ICONS.live },
      { id: "movies", label: "Películas", icon: ICONS.movies },
      { id: "anime", label: "Anime", icon: ICONS.anime },
      { id: "filters", label: "Filtros", icon: ICONS.filters }
    ];

    for (var i = 0; i < tabsDef.length; i++) {
      (function (t) {
        var item = el("div", "xv-tab-item xv-focusable" + (_activeTab === t.id ? " is-selected" : ""));
        item.setAttribute("data-tab", t.id);
        item.appendChild(el("div", "xv-tab-pill"));
        var ic = el("div", "xv-tab-icon");
        ic.innerHTML = t.icon;
        item.appendChild(ic);
        item.appendChild(el("div", "xv-tab-title", t.label));
        item._activate = function () {
          switchTab(t.id, true);
        };
        item.onclick = item._activate;
        _tabsEl.appendChild(item);
      })(tabsDef[i]);
    }

    _tabsEl.appendChild(el("div", "xv-tab-sep"));

    var exitItem = el("div", "xv-tab-item xv-focusable");
    exitItem.appendChild(el("div", "xv-tab-pill"));
    var eic = el("div", "xv-tab-icon");
    eic.innerHTML = ICONS.exit;
    exitItem.appendChild(eic);
    exitItem.appendChild(el("div", "xv-tab-title", "Salir"));
    exitItem._activate = function () { close(); };
    exitItem.onclick = exitItem._activate;
    _tabsEl.appendChild(exitItem);

    root.appendChild(_tabsEl);

    // Contenedor de la pantalla de detalles con portada
    _detailEl = el("div", "");
    _detailEl.id = "xe-vip-detail";
    root.appendChild(_detailEl);

    switchTab(_activeTab, true);
  }

  function switchTab(tabId, focusContent) {
    _activeTab = tabId;
    if (_tabsEl) {
      var tabEls = _tabsEl.querySelectorAll(".xv-tab-item[data-tab]");
      for (var i = 0; i < tabEls.length; i++) {
        tabEls[i].classList.toggle("is-selected", tabEls[i].getAttribute("data-tab") === tabId);
      }
    }
    if (tabId === "movies") renderVodTab("movies", ADULT_MOVIES_COL, "Películas +18", ICONS.movies, focusContent);
    else if (tabId === "anime") renderVodTab("anime", ADULT_ANIME_COL, "Anime +18", ICONS.anime, focusContent);
    else if (tabId === "live") renderLiveTab(focusContent);
    else if (tabId === "filters") renderFiltersTab(focusContent);
  }

  /* ========================================================================
   * CARGA DE CATÁLOGOS VOD (Películas / Anime / Filtros)
   * ======================================================================== */
  function updateMoreStatus(container, bucketKey) {
    if (!container) return;
    var oldStatus = container.querySelector(".xv-more-status");
    if (oldStatus && oldStatus.parentNode) oldStatus.parentNode.removeChild(oldStatus);
    var st = _state[bucketKey];
    if (st && st.loading && st.items.length > 0) {
      container.appendChild(el("div", "xv-more-status", "Cargando más títulos..."));
    }
  }

  function loadVodPage(bucketKey, columnId, focusFirst) {
    var st = _state[bucketKey];
    if (st.loading) return;
    st.loading = true;
    var nextPage = st.page + 1;
    var isAppend = st.items.length > 0;
    if (isAppend) {
      if (bucketKey === "filters" && _activeTab === "filters") updateMoreStatus(d.getElementById("xv-flt-res-wrap"), "filters");
      else if (bucketKey === _activeTab) updateMoreStatus(d.getElementById("xv-vod-scroll"), bucketKey);
    }

    bridgeCall("vipAdultShelf", { columnId: columnId, pageNum: nextPage, pageSize: 30 }, function (err, res) {
      st.loading = false;
      if (!_active) return;
      if (err || !res || !res.returnValue) {
        if (bucketKey === "filters") {
          if (isAppend) updateMoreStatus(d.getElementById("xv-flt-res-wrap"), "filters");
          else renderFilterResults(false);
        } else if (bucketKey === _activeTab) {
          if (isAppend) updateMoreStatus(d.getElementById("xv-vod-scroll"), bucketKey);
          else renderVodGrid(bucketKey, columnId, focusFirst);
        }
        return;
      }
      var items = Array.isArray(res.items) ? res.items : [];
      var prevLen = st.items.length;
      st.page = nextPage;
      st.loaded = true;
      st.hasMore = !!res.hasMore && items.length > 0;
      st.total = Number(res.totalSize || items.length || 0);
      for (var i = 0; i < items.length; i++) st.items.push(items[i]);

      if (bucketKey === "filters" && _activeTab === "filters") {
        if (isAppend && prevLen > 0) {
          var resWrap = d.getElementById("xv-flt-res-wrap");
          var fGrid = resWrap && resWrap.querySelector(".xv-flt-grid");
          if (fGrid) {
            for (var fi = 0; fi < items.length; fi++) fGrid.appendChild(makePosterCard(items[fi], "xv-fcard"));
            var fCnt = d.getElementById("xv-flt-count");
            if (fCnt && st.total) fCnt.textContent = st.total + " títulos · " + _activeFilterName;
            updateMoreStatus(resWrap, "filters");
            return;
          }
        }
        renderFilterResults(false);
      } else if (bucketKey === _activeTab) {
        if (isAppend && prevLen > 0) {
          var vScroll = d.getElementById("xv-vod-scroll");
          var vGrid = vScroll && vScroll.querySelector(".xv-grid");
          if (vGrid) {
            for (var vi = 0; vi < items.length; vi++) vGrid.appendChild(makePosterCard(items[vi], "xv-card"));
            var vCnt = d.getElementById("xv-vod-count");
            if (vCnt && st.total) vCnt.textContent = st.total + " títulos";
            updateMoreStatus(vScroll, bucketKey);
            return;
          }
        }
        renderVodGrid(bucketKey, columnId, focusFirst);
      }
    });
  }

  function makePosterCard(item, cardClass) {
    var card = el("div", cardClass + " xv-focusable");
    var img = d.createElement("img");
    img.className = "p-img";
    img.alt = "";
    img.src = normImg(item.poster || item.landscape) || "media/ui/common/bg_placehoder_vertical.png";
    img.onerror = function () {
      if (!this._fbDone) {
        this._fbDone = true;
        this.src = "media/ui/common/bg_placehoder_vertical.png";
      }
    };
    card.appendChild(img);
    card.appendChild(el("div", "p-title", item.title || "Sin título"));
    card._activate = function () { openVipDetail(item, card); };
    card.onclick = card._activate;
    return card;
  }

  function renderVodTab(bucketKey, columnId, title, iconSvg, focusFirst) {
    if (!_pagesEl) return;
    clearEl(_pagesEl);
    var wrap = el("div", "xv-page-wrap");

    var head = el("div", "xv-sec-header");
    var hl = el("div", "xv-sec-head-left");
    var ic = el("div", "xv-sec-icon");
    ic.innerHTML = iconSvg;
    hl.appendChild(ic);
    hl.appendChild(el("h1", "xv-sec-title", title));
    var cnt = el("span", "xv-sec-count", _state[bucketKey].total ? (_state[bucketKey].total + " títulos") : "Cargando...");
    cnt.id = "xv-vod-count";
    hl.appendChild(cnt);
    head.appendChild(hl);
    wrap.appendChild(head);

    var scroll = el("div", "xv-scroll");
    scroll.id = "xv-vod-scroll";
    wrap.appendChild(scroll);
    _pagesEl.appendChild(wrap);

    var st = _state[bucketKey];
    if (!st.loaded && !st.loading) {
      scroll.appendChild(el("div", "xv-empty", "Cargando catálogo..."));
      loadVodPage(bucketKey, columnId, focusFirst);
    } else {
      renderVodGrid(bucketKey, columnId, focusFirst);
    }
  }

  function renderVodGrid(bucketKey, columnId, focusFirst) {
    var scroll = d.getElementById("xv-vod-scroll");
    if (!scroll) return;
    var st = _state[bucketKey];
    var cntEl = d.getElementById("xv-vod-count");
    if (cntEl && st.total) cntEl.textContent = st.total + " títulos";

    clearEl(scroll);
    if (!st.items.length) {
      scroll.appendChild(el("div", "xv-empty", st.loading ? "Cargando catálogo..." : "No se encontraron títulos disponibles en este momento."));
      return;
    }

    var grid = el("div", "xv-grid");
    var firstCard = null;
    for (var i = 0; i < st.items.length; i++) {
      var card = makePosterCard(st.items[i], "xv-card");
      if (!firstCard) firstCard = card;
      grid.appendChild(card);
    }
    scroll.appendChild(grid);
    updateMoreStatus(scroll, bucketKey);

    if (focusFirst && firstCard) setFocus(firstCard);
  }

  /* ========================================================================
   * TV EN VIVO +18 (44 canales)
   * ======================================================================== */
  function renderLiveTab(focusFirst) {
    if (!_pagesEl) return;
    clearEl(_pagesEl);
    var wrap = el("div", "xv-page-wrap");

    var head = el("div", "xv-sec-header");
    var hl = el("div", "xv-sec-head-left");
    var ic = el("div", "xv-sec-icon");
    ic.innerHTML = ICONS.live;
    hl.appendChild(ic);
    hl.appendChild(el("h1", "xv-sec-title", "TV En Vivo +18"));
    var cnt = el("span", "xv-sec-count", _state.live.items.length ? (_state.live.items.length + " canales") : "Cargando...");
    cnt.id = "xv-live-count";
    hl.appendChild(cnt);
    head.appendChild(hl);
    wrap.appendChild(head);

    var scroll = el("div", "xv-scroll");
    scroll.id = "xv-live-scroll";
    wrap.appendChild(scroll);
    _pagesEl.appendChild(wrap);

    if (!_state.live.loaded && !_state.live.loading) {
      _state.live.loading = true;
      scroll.appendChild(el("div", "xv-empty", "Cargando canales en vivo +18..."));
      bridgeCall("vipAdultLive", {}, function (err, res) {
        _state.live.loading = false;
        if (!_active || _activeTab !== "live") return;
        if (!err && res && res.returnValue && Array.isArray(res.channels)) {
          _state.live.items = res.channels;
          _state.live.loaded = true;
        }
        renderLiveGrid(focusFirst);
      });
    } else {
      renderLiveGrid(focusFirst);
    }
  }

  function renderLiveGrid(focusFirst) {
    var scroll = d.getElementById("xv-live-scroll");
    if (!scroll) return;
    var cnt = d.getElementById("xv-live-count");
    if (cnt && _state.live.items.length) cnt.textContent = _state.live.items.length + " canales";
    clearEl(scroll);

    if (!_state.live.items.length) {
      scroll.appendChild(el("div", "xv-empty", "No se pudieron cargar los canales en vivo +18."));
      return;
    }

    var grid = el("div", "xv-live-grid");
    var firstCard = null;
    for (var i = 0; i < _state.live.items.length; i++) {
      (function (ch, idx) {
        var card = el("div", "xv-ch-card xv-focusable");
        card.appendChild(el("div", "xv-ch-num", (idx + 1 < 10 ? "0" : "") + (idx + 1)));
        var logo = d.createElement("img");
        logo.className = "xv-ch-logo";
        logo.alt = "";
        logo.src = normImg(ch.logo) || "icon.png";
        logo.onerror = function () { if (!this._fbDone) { this._fbDone = true; this.src = "icon.png"; } };
        card.appendChild(logo);
        var info = el("div", "xv-ch-info");
        info.appendChild(el("div", "xv-ch-name", ch.name || ("Canal " + (idx + 1))));
        info.appendChild(el("div", "xv-ch-sub", "● EN VIVO"));
        card.appendChild(info);
        card._activate = function () { launchVipLive(ch, _state.live.items, idx); };
        card.onclick = card._activate;
        if (!firstCard) firstCard = card;
        grid.appendChild(card);
      })(_state.live.items[i], i);
    }
    scroll.appendChild(grid);
    if (focusFirst && firstCard) setFocus(firstCard);
  }

  /* ========================================================================
   * FILTROS DE CATÁLOGO +18 (Réplica exacta de #screen-filter)
   * ======================================================================== */
  function renderFilterResults(focusFirst) {
    var resWrap = d.getElementById("xv-flt-res-wrap");
    if (!resWrap) return;
    var cnt = d.getElementById("xv-flt-count");
    var st = _state.filters;
    if (cnt) cnt.textContent = st.total ? (st.total + " títulos · " + _activeFilterName) : _activeFilterName;

    clearEl(resWrap);
    if (!st.items.length) {
      resWrap.appendChild(el("div", "xv-empty", st.loading ? ("Cargando " + _activeFilterName + "...") : "No se encontraron títulos en esta categoría."));
      return;
    }

    var grid = el("div", "xv-flt-grid");
    var firstCard = null;
    for (var i = 0; i < st.items.length; i++) {
      var card = makePosterCard(st.items[i], "xv-fcard");
      if (!firstCard) firstCard = card;
      grid.appendChild(card);
    }
    resWrap.appendChild(grid);
    updateMoreStatus(resWrap, "filters");
    if (focusFirst && firstCard) setFocus(firstCard);
  }

  function renderFiltersTab(focusFirst) {
    if (!_pagesEl) return;
    clearEl(_pagesEl);
    var wrap = el("div", "xv-page-wrap");

    var head = el("div", "xv-sec-header");
    var hl = el("div", "xv-sec-head-left");
    var ic = el("div", "xv-sec-icon");
    ic.innerHTML = ICONS.filters;
    hl.appendChild(ic);
    hl.appendChild(el("h1", "xv-sec-title", "Filtros de Catálogo +18"));
    var cnt = el("span", "xv-sec-count", _activeFilterName);
    cnt.id = "xv-flt-count";
    hl.appendChild(cnt);
    head.appendChild(hl);

    var resetBtn = el("div", "xv-reset-btn xv-focusable");
    resetBtn.innerHTML = ICONS.reset + "<span>Restablecer</span>";
    resetBtn._activate = function () {
      if (_state.filters.cats.length) {
        var c0 = _state.filters.cats[0];
        selectFilterCat(Number(c0.id), c0.name);
      }
    };
    resetBtn.onclick = resetBtn._activate;
    head.appendChild(resetBtn);
    wrap.appendChild(head);

    var body = el("div", "xv-flt-body");
    body.id = "xv-flt-body";
    wrap.appendChild(body);
    _pagesEl.appendChild(wrap);

    function selectFilterCat(catId, catName) {
      _activeFilterId = Number(catId);
      _activeFilterName = catName;
      _state.filters.items = [];
      _state.filters.page = 0;
      _state.filters.hasMore = true;
      _state.filters.total = 0;
      _state.filters.colId = _activeFilterId;
      var pills = body.querySelectorAll(".xv-flt-pill");
      for (var k = 0; k < pills.length; k++) {
        pills[k].classList.toggle("is-selected", pills[k]._catId === _activeFilterId);
      }
      var sumVal = d.getElementById("xv-flt-sum-val");
      if (sumVal) sumVal.textContent = catName;
      var rw = d.getElementById("xv-flt-res-wrap");
      if (rw) {
        clearEl(rw);
        rw.appendChild(el("div", "xv-empty", "Cargando " + catName + "..."));
      }
      loadVodPage("filters", _activeFilterId, false);
    }

    function getAdultCatIcon(name) {
      var s = String(name || "").toLowerCase();
      if (/recen|new|nuevo|hot|trend/.test(s)) {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>';
      }
      if (/gay/.test(s)) {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8.5" cy="14.5" r="4.5"/><path d="M11.7 11.3L16 7m-3 0h3v3"/><circle cx="14.5" cy="14.5" r="4.5"/><path d="M17.7 11.3L21 8m-2.5 0H21v2.5"/></svg>';
      }
      if (/lesb/.test(s)) {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8.5" cy="9.5" r="4.2"/><path d="M8.5 13.7V20m-2.5-2.5h5"/><circle cx="15.5" cy="9.5" r="4.2"/><path d="M15.5 13.7V20m-2.5-2.5h5"/></svg>';
      }
      if (/trans|shem|bi\b/.test(s)) {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="11" r="4.5"/><path d="M12 15.5V21m-2.5-2.5h5"/><path d="M15.2 7.8L19.5 3.5M16 3.5h3.5V7"/><path d="M8.8 7.8L4.5 3.5M8 3.5H4.5V7"/></svg>';
      }
      if (/group|orgy|three|gang|trio|multi/.test(s)) {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3"/><circle cx="16.5" cy="9" r="2.5"/><path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><path d="M15 14.3c2.2.4 4 2 4.5 4.7"/></svg>';
      }
      if (/cosplay|role|unif|fetish|bdsm|bond|dom/.test(s)) {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5C3 8 6.5 7 12 7s9 1 9 3.5c0 4-3 6.5-6 6.5-1.5 0-2.4-.8-3-1.8-.6 1-1.5 1.8-3 1.8-3 0-6-2.5-6-6.5z"/><circle cx="8.5" cy="11.5" r="1.4"/><circle cx="15.5" cy="11.5" r="1.4"/></svg>';
      }
      if (/anime|hentai|cartoon|3d/.test(s)) {
        return ICONS.anime;
      }
      if (/short|clip|reel|quick/.test(s)) {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 4 14 11 14 10 22 20 10 13 10 13 2"/></svg>';
      }
      if (/europ|eua|usa|asia|ásia|jap|jav|latin|bras|rus|kor|chin|arab|ind/.test(s)) {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><line x1="3" y1="12" x2="21" y2="12"/></svg>';
      }
      if (/cream|cum|squirt|wet|oil/.test(s)) {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.8C12 2.8 6 9.8 6 14.2a6 6 0 0 0 12 0C18 9.8 12 2.8 12 2.8z"/><path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5"/></svg>';
      }
      if (/oral|blow|kiss|deep|mouth/.test(s)) {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12c2.5-3.2 5.2-4.2 7.2-2.8 1 .7 1.8.7 1.8.7s.8 0 1.8-.7c2-1.4 4.7-.4 7.2 2.8-2.5 3.6-5.5 5.2-9 5.2S5.5 15.6 3 12z"/><path d="M6.5 12h11"/></svg>';
      }
      if (/mastur|solo|toy|vib/.test(s)) {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20.5s-7-4.4-7-10a4.2 4.2 0 0 1 7-3.1A4.2 4.2 0 0 1 19 10.5c0 5.6-7 10-7 10z"/><path d="M12 8.5v5"/><path d="M9.5 11h5"/></svg>';
      }
      if (/brazz|bang|naugh|studio|vip|prem|hd|4k|best|top/.test(s)) {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18h18l-1.5-10-4.5 4-3-6-3 6-4.5-4L3 18z"/></svg>';
      }
      if (/pov|cam|amat|home|real|cast/.test(s)) {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="13" height="12" rx="2"/><polygon points="16 10 21 7 21 17 16 14 16 10"/></svg>';
      }
      if (/milf|matur|mom|coug|step|wife/.test(s)) {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 3 20 9 12 21 4 9 12 3"/><line x1="4" y1="9" x2="20" y2="9"/></svg>';
      }
      /* Icono sexualidad estándar (símbolos entrelazados Venus + Marte) */
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9.5" cy="13.5" r="4.5"/><path d="M9.5 18v3.5m-2.2-1.8h4.4"/><circle cx="14.5" cy="10.5" r="4.5"/><path d="M17.7 7.3L21 4m-3 0h3v3"/></svg>';
    }

    function buildSplit(cats) {
      clearEl(body);
      var card = el("div", "xv-flt-card");
      card.id = "xv-flt-card";

      var summary = el("div", "xv-flt-summary");
      summary.appendChild(el("div", "xv-flt-arrow-ic", "▸"));
      summary.appendChild(el("div", "xv-flt-vert-bar"));
      card.appendChild(summary);

      card.appendChild(el("div", "xv-flt-col-title", "Categorías (" + cats.length + ")"));
      var listEl = el("div", "xv-flt-list");
      var activeOpt = null;
      for (var i = 0; i < cats.length; i++) {
        (function (cat) {
          var isSel = Number(cat.id) === Number(_activeFilterId);
          var pill = el("div", "xv-flt-pill xv-focusable" + (isSel ? " is-selected" : ""));
          pill._catId = Number(cat.id);
          var icSpan = el("span", "xv-flt-pill-ic");
          icSpan.innerHTML = getAdultCatIcon(cat.name);
          pill.appendChild(icSpan);
          pill.appendChild(el("span", "xv-flt-pill-lbl", cat.name));
          pill.appendChild(el("span", "xv-flt-pill-chk", "✓"));
          pill._activate = function () { selectFilterCat(cat.id, cat.name); };
          pill.onclick = pill._activate;
          if (isSel) activeOpt = pill;
          listEl.appendChild(pill);
        })(cats[i]);
      }
      card.appendChild(listEl);

      var resWrap = el("div", "xv-flt-res-wrap");
      resWrap.id = "xv-flt-res-wrap";

      body.appendChild(card);
      body.appendChild(resWrap);
      if (focusFirst && activeOpt) setFocus(activeOpt);
    }

    if (_state.filters.catsLoaded && _state.filters.cats.length) {
      buildSplit(_state.filters.cats);
      if (_state.filters.items.length && Number(_state.filters.colId) === Number(_activeFilterId)) {
        renderFilterResults(false);
      } else {
        var rw0 = d.getElementById("xv-flt-res-wrap");
        if (rw0) rw0.appendChild(el("div", "xv-empty", "Cargando " + _activeFilterName + "..."));
        loadVodPage("filters", _activeFilterId, false);
      }
      return;
    }

    body.appendChild(el("div", "xv-empty", "Cargando categorías de catálogo +18..."));
    bridgeCall("vipAdultCategories", {}, function (err, res) {
      if (!_active || _activeTab !== "filters") return;
      var cats = (!err && res && res.returnValue && Array.isArray(res.categories)) ? res.categories : [];
      _state.filters.cats = cats;
      _state.filters.catsLoaded = true;
      if (cats.length) {
        _activeFilterId = Number(cats[0].id);
        _activeFilterName = cats[0].name;
        _state.filters.colId = _activeFilterId;
        buildSplit(cats);
        var rw1 = d.getElementById("xv-flt-res-wrap");
        if (rw1) rw1.appendChild(el("div", "xv-empty", "Cargando " + _activeFilterName + "..."));
        loadVodPage("filters", _activeFilterId, false);
      } else {
        clearEl(body);
        body.appendChild(el("div", "xv-empty", "No se pudieron cargar las categorías en este momento."));
      }
    });
  }

  /* ========================================================================
   * PANTALLA DE DETALLES CON PORTADA (Réplica de #screen-detail)
   * ======================================================================== */
  function openVipDetail(item, sourceCard) {
    if (!item || !_detailEl) return;
    _savedCatalogFocus = sourceCard || _focusEl;
    _detailItem = item;
    _detailOpen = true;
    _lastBackGuardTs = Date.now();

    renderDetailDom(item, true);
    _detailEl.classList.add("is-open");

    // Cargar metadatos reales (sinopsis, puntuación, año, reparto, géneros) del portal
    bridgeCall("detail", { contentId: item.contentId || item.id, type: "1" }, function (err, res) {
      if (!_detailOpen || !_detailItem || String(_detailItem.contentId || _detailItem.id) !== String(item.contentId || item.id)) return;
      if (!err && res && res.item) {
        var dItem = res.item;
        var merged = {};
        for (var k in item) if (item.hasOwnProperty(k)) merged[k] = item[k];
        if (dItem.title) merged.title = dItem.title;
        if (dItem.score && dItem.score !== "—") merged.score = dItem.score;
        if (dItem.year && dItem.year !== "—") merged.year = dItem.year;
        if (dItem.duration) merged.duration = dItem.duration;
        if (dItem.country) merged.country = dItem.country;
        if (dItem.director) merged.director = dItem.director;
        if (dItem.actors) merged.actors = dItem.actors;
        if (dItem.synopsis) merged.synopsis = dItem.synopsis;
        if (Array.isArray(dItem.genres) && dItem.genres.length) merged.genres = dItem.genres;
        if (dItem.poster) merged.poster = dItem.poster;
        if (dItem.backdrop) merged.backdrop = dItem.backdrop;
        merged.audience = "adult";
        _detailItem = merged;
        renderDetailDom(merged, false);
      } else {
        var synEl = _detailEl.querySelector(".xv-det-syn");
        if (synEl && synEl.getAttribute("data-loading") === "1") {
          synEl.textContent = "Contenido exclusivo para adultos (+18). Presiona Reproducir para iniciar el video.";
          synEl.removeAttribute("data-loading");
        }
      }
    });
  }

  function getSimilarAdultItems(currentItem) {
    var curId = String((currentItem && (currentItem.contentId || currentItem.id)) || "");
    var pool = [];
    if (_activeTab === "anime" && _state.anime.items.length) pool = _state.anime.items;
    else if (_activeTab === "filters" && _state.filters.items.length) pool = _state.filters.items;
    else if (_state.movies.items.length) pool = _state.movies.items;
    else if (_state.anime.items.length) pool = _state.anime.items;

    var out = [];
    var seen = {};
    if (curId) seen[curId] = true;
    for (var i = 0; i < pool.length && out.length < 16; i++) {
      var it = pool[i];
      if (!it) continue;
      var id = String(it.contentId || it.id || "");
      if (!id || seen[id]) continue;
      seen[id] = true;
      out.push(it);
    }
    return out;
  }

  function renderDetailDom(item, isInitial) {
    if (!_detailEl) return;
    clearEl(_detailEl);

    // Barra superior limpia (ECLEX TV +18 + botón Atrás circular)
    var topbar = el("div", "xv-det-topbar");
    var tbBrand = el("div", "xv-det-topbrand");
    var tbImg = d.createElement("img");
    tbImg.src = "media/ui/common/eclex_logo.png";
    tbImg.alt = "ECLEX TV";
    tbBrand.appendChild(tbImg);
    tbBrand.appendChild(el("span", "xv-det-topbrand-tag", "+18"));
    topbar.appendChild(tbBrand);

    var topBack = el("div", "xv-det-topback xv-focusable", "‹");
    topBack._activate = function () { closeVipDetail(); };
    topBack.onclick = topBack._activate;
    topbar.appendChild(topBack);
    _detailEl.appendChild(topbar);

    // Hero superior panorámico estilo ExuTV / Apple TV
    var hero = el("div", "xv-det-hero");
    var bgUrl = normImg(item.backdrop || item.landscape || item.poster);
    if (bgUrl) {
      var bgImg = d.createElement("img");
      bgImg.className = "xv-det-bg";
      bgImg.alt = "";
      bgImg.src = bgUrl;
      hero.appendChild(bgImg);
    }
    hero.appendChild(el("div", "xv-det-vignette"));

    var left = el("div", "xv-det-left");
    left.appendChild(el("div", "xv-det-title", item.title || "Sin título"));

    var metaParts = [];
    metaParts.push(_activeTab === "anime" ? "Anime" : "Película");
    if (Array.isArray(item.genres) && item.genres.length) {
      metaParts.push(String(item.genres[0]).trim());
    } else {
      metaParts.push("Adult");
    }
    if (item.year && item.year !== "—") metaParts.push(String(item.year).slice(0, 4));
    if (item.duration) metaParts.push(item.duration);
    left.appendChild(el("div", "xv-det-meta", metaParts.join("  ·  ")));

    var badges = el("div", "xv-det-badges");
    if (item.score && item.score !== "—") {
      var st = el("div", "xv-det-star");
      st.innerHTML = "<b>★</b>" + String(item.score);
      badges.appendChild(st);
    }
    badges.appendChild(el("div", "xv-det-hd", "HD"));
    badges.appendChild(el("div", "xv-det-age", "+18"));
    left.appendChild(badges);

    var infoBox = el("div", "xv-det-info-box");
    var synText = item.synopsis || (isInitial ? "Cargando información..." : "Contenido exclusivo para adultos (+18). Presiona Reproducir para iniciar el video.");
    var extraInfo = [];
    if (item.director) extraInfo.push("Director: " + item.director);
    if (item.actors) extraInfo.push("Reparto: " + item.actors);
    infoBox.textContent = extraInfo.length ? (synText + "  ·  " + extraInfo.join("  ·  ")) : synText;

    var btns = el("div", "xv-det-btns");
    var playBtn = el("div", "xv-det-play xv-focusable");
    playBtn.innerHTML = ICONS.play + "<span>" + (_activeTab === "anime" ? "Reproducir anime" : "Reproducir película") + "</span>";
    playBtn._activate = function () { launchVipVod(_detailItem || item); };
    playBtn.onclick = playBtn._activate;
    btns.appendChild(playBtn);

    var infoBtn = el("div", "xv-det-circle xv-focusable", "i");
    infoBtn._activate = function () { infoBox.classList.toggle("is-open"); };
    infoBtn.onclick = infoBtn._activate;
    btns.appendChild(infoBtn);

    var backBtn = el("div", "xv-det-circle xv-focusable", "←");
    backBtn._activate = function () { closeVipDetail(); };
    backBtn.onclick = backBtn._activate;
    btns.appendChild(backBtn);

    left.appendChild(btns);
    left.appendChild(infoBox);
    hero.appendChild(left);
    _detailEl.appendChild(hero);

    // Fila inferior: Quizá te guste (100% contenido +18)
    var simWrap = el("div", "xv-det-sim-wrap");
    simWrap.appendChild(el("h2", "xv-det-sim-title", "Quizá te guste"));
    var track = el("div", "xv-det-sim-track");
    var sims = getSimilarAdultItems(item);
    for (var s = 0; s < sims.length; s++) {
      (function (simItem) {
        var sc = el("div", "xv-sim-card xv-focusable");
        var simImg = d.createElement("img");
        simImg.alt = "";
        simImg.src = normImg(simItem.poster || simItem.landscape) || "media/ui/common/bg_placehoder_vertical.png";
        simImg.onerror = function () {
          if (!this._fbDone) { this._fbDone = true; this.src = "media/ui/common/bg_placehoder_vertical.png"; }
        };
        sc.appendChild(simImg);
        sc.appendChild(el("div", "xv-sim-grad"));
        var sInfo = el("div", "xv-sim-info");
        sInfo.appendChild(el("div", "xv-sim-name", simItem.title || "Sin título"));
        var sMeta = el("div", "xv-sim-meta");
        var sScore = (simItem.score && simItem.score !== "—") ? ("<b>★</b> " + simItem.score + "  ·  ") : "";
        sMeta.innerHTML = sScore + "+18";
        sInfo.appendChild(sMeta);
        sc.appendChild(sInfo);
        sc._activate = function () { openVipDetail(simItem, _savedCatalogFocus); };
        sc.onclick = sc._activate;
        track.appendChild(sc);
      })(sims[s]);
    }
    simWrap.appendChild(track);
    _detailEl.appendChild(simWrap);

    setFocus(playBtn);
  }

  function closeVipDetail() {
    _detailOpen = false;
    _lastBackGuardTs = Date.now();
    if (_detailEl) _detailEl.classList.remove("is-open");
    if (_savedCatalogFocus && _rootEl && _rootEl.contains(_savedCatalogFocus)) {
      setFocus(_savedCatalogFocus);
    } else {
      var list = getFocusableList();
      if (list.length) setFocus(list[0]);
    }
  }

  /* ========================================================================
   * REPRODUCTOR + LISTADO INTERNO DE CANALES +18 (Réplica de #player-channels)
   * ======================================================================== */
  var _lastLaunchTs = 0;

  function launchVipVod(item) {
    if (!w.__xuper || typeof w.__xuper.playVipVod !== "function") return;
    var now = Date.now();
    if (now - _lastLaunchTs < 400) return;
    _lastLaunchTs = now;
    _pausedForPlayer = true;
    _active = false;
    if (_rootEl) _rootEl.classList.remove("is-open");
    w.__xuper.playVipVod(item);
  }

  function launchVipLive(ch, list, idx) {
    if (!w.__xuper || typeof w.__xuper.playVipLive !== "function") return;
    var now = Date.now();
    if (now - _lastLaunchTs < 400) return;
    _lastLaunchTs = now;
    _pausedForPlayer = true;
    _active = false;
    if (_rootEl) _rootEl.classList.remove("is-open");
    w.__xuper.playVipLive(ch, list || _state.live.items, typeof idx === "number" ? idx : 0);
  }

  function ensureDrawer() {
    injectStyles();
    if (_drawerEl && _drawerEl.parentNode) return _drawerEl;
    _drawerEl = el("div", "");
    _drawerEl.id = "xe-vip-drawer";
    var parent = d.getElementById("app") || d.body;
    parent.appendChild(_drawerEl);
    return _drawerEl;
  }

  function setDrawerFocus(idx) {
    if (!_drawerRows.length) return;
    var clamped = Math.max(0, Math.min(_drawerRows.length - 1, idx));
    if (_drawerRows[_drawerFocusIdx]) _drawerRows[_drawerFocusIdx].classList.remove("is-focused");
    _drawerFocusIdx = clamped;
    var row = _drawerRows[_drawerFocusIdx];
    if (row) {
      row.classList.add("is-focused");
      try {
        var listEl = _drawerEl ? _drawerEl.querySelector(".xv-drw-list") : null;
        if (listEl) {
          var top = row.offsetTop;
          var h = row.offsetHeight;
          if (top < listEl.scrollTop + 16) listEl.scrollTop = Math.max(0, top - 20);
          else if (top + h > listEl.scrollTop + listEl.clientHeight - 16) {
            listEl.scrollTop = top + h - listEl.clientHeight + 24;
          }
        }
      } catch (_) {}
    }
  }

  function openLiveDrawer(channels, currentIdx) {
    var list = Array.isArray(channels) && channels.length ? channels : _state.live.items;
    if (!list || !list.length) return;
    var drw = ensureDrawer();
    clearEl(drw);
    _drawerRows = [];
    _drawerOpen = true;
    _lastBackGuardTs = Date.now();

    var panel = el("div", "xv-drw-panel");
    var head = el("div", "xv-drw-head");
    head.appendChild(el("div", "xv-drw-title", "TV En Vivo +18"));
    var sub = el("div", "xv-drw-sub");
    sub.innerHTML = "<b>" + list.length + " canales</b>  ·  ↑↓ Navegar  ·  OK Sintonizar";
    head.appendChild(sub);
    panel.appendChild(head);

    var listBox = el("div", "xv-drw-list");
    var curI = Math.max(0, Math.min(list.length - 1, Number(currentIdx) || 0));
    for (var i = 0; i < list.length; i++) {
      (function (ch, idx) {
        var row = el("div", "xv-drw-row" + (idx === curI ? " is-current" : ""));
        var lBox = el("div", "xv-drw-logo-box");
        var logo = d.createElement("img");
        logo.className = "xv-drw-logo";
        logo.alt = "";
        logo.src = normImg(ch.logo) || "icon.png";
        logo.onerror = function () { if (!this._fbDone) { this._fbDone = true; this.src = "icon.png"; } };
        lBox.appendChild(logo);
        row.appendChild(lBox);
        row.appendChild(el("div", "xv-drw-num", (idx + 1 < 10 ? "0" : "") + (idx + 1)));
        row.appendChild(el("div", "xv-drw-name", ch.name || ("Canal " + (idx + 1))));
        if (idx === curI) {
          var badge = el("div", "xv-drw-now");
          badge.innerHTML = '<span class="xv-drw-dot"></span>EN VIVO';
          row.appendChild(badge);
        }
        row.onclick = function () {
          closeLiveDrawer();
          if (w.__xuper && typeof w.__xuper.tuneVipLiveIndex === "function") {
            w.__xuper.tuneVipLiveIndex(idx);
          }
        };
        _drawerRows.push(row);
        listBox.appendChild(row);
      })(list[i], i);
    }
    panel.appendChild(listBox);
    drw.appendChild(panel);
    drw.classList.add("is-open");
    _drawerFocusIdx = curI;
    setDrawerFocus(curI);
  }

  function closeLiveDrawer() {
    _drawerOpen = false;
    _lastBackGuardTs = Date.now();
    if (_drawerEl) _drawerEl.classList.remove("is-open");
  }

  /* ========================================================================
   * PANTALLA DE PIN PARENTAL (+18) Y PANEL EN CONFIGURACIÓN -> CONTROL PARENTAL
   * ======================================================================== */
  var LOCK_SHIELD_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 4v5c0 4.5-3 8.2-7 9.5C8 20.2 5 16.5 5 12V7l7-4z"/><rect x="9.5" y="11" width="5" height="4.5" rx="1"/><path d="M10.5 11V9.5a1.5 1.5 0 0 1 3 0V11"/></svg>';

  function renderPinScreen(opts) {
    var root = ensureRoot();
    clearEl(root);
    _detailOpen = false;
    _detailItem = null;
    _pinModeActive = true;

    var mode = opts.mode || "unlock"; // "unlock" | "change" | "reset"
    var step = 0; // change: 0=actual, 1=nuevo, 2=confirmar; unlock/reset: 0=actual
    var digits = "";
    var newPinDraft = "";

    var wrap = el("div", "xv-pin-wrap");
    var card = el("div", "xv-pin-card");
    var left = el("div", "xv-pin-left");

    var badge = el("div", "xv-pin-badge");
    badge.innerHTML = LOCK_SHIELD_SVG + "<span>" + (mode === "unlock" ? "Control Parental · +18" : "Seguridad · Control Parental") + "</span>";
    left.appendChild(badge);

    var titleEl = el("h1", "xv-pin-title", "");
    var subEl = el("div", "xv-pin-sub", "");
    left.appendChild(titleEl);
    left.appendChild(subEl);

    var stepsEl = null;
    if (mode === "change") {
      stepsEl = el("div", "xv-pin-steps");
      left.appendChild(stepsEl);
    }

    var boxesWrap = el("div", "xv-pin-boxes");
    var boxEls = [];
    for (var b = 0; b < 4; b++) {
      var bx = el("div", "xv-pin-box");
      boxesWrap.appendChild(bx);
      boxEls.push(bx);
    }
    left.appendChild(boxesWrap);

    var msgEl = el("div", "xv-pin-msg", "");
    left.appendChild(msgEl);

    if (isDefaultPin()) {
      var hint = el("div", "xv-pin-hint");
      hint.innerHTML = "La contraseña inicial se encuentra disponible en el <b>canal oficial de Telegram</b>. Puedes cambiarla en <b>Configuración › Control parental</b>.";
      left.appendChild(hint);
    }

    var cancelBtn = el("div", "xv-pin-cancel xv-focusable", "Cancelar");
    cancelBtn._activate = function () {
      _pinModeActive = false;
      _pinKeyHandler = null;
      if (typeof opts.onCancel === "function") opts.onCancel();
      else close();
    };
    cancelBtn.onclick = cancelBtn._activate;
    left.appendChild(cancelBtn);
    card.appendChild(left);

    /* Teclado numérico 3x4 */
    var pad = el("div", "xv-pin-pad");
    var rows = [
      ["1", "2", "3"],
      ["4", "5", "6"],
      ["7", "8", "9"],
      ["⌫", "0", "✓"]
    ];
    var firstKeyEl = null;

    function updateStepCopy() {
      if (mode === "unlock") {
        titleEl.textContent = "Acceso restringido +18";
        subEl.textContent = "Ingresa tu PIN de 4 dígitos con las flechas o los números del control remoto.";
      } else if (mode === "reset") {
        titleEl.textContent = "Restablecer PIN inicial";
        subEl.textContent = "Por seguridad, ingresa tu PIN actual de 4 dígitos para confirmar.";
      } else if (mode === "mode") {
        titleEl.textContent = "Cambiar frecuencia de bloqueo";
        subEl.textContent = "Por seguridad, ingresa tu PIN actual de 4 dígitos para autorizar este cambio.";
      } else {
        if (step === 0) {
          titleEl.textContent = "Cambiar PIN parental";
          subEl.textContent = "Paso 1: Ingresa tu PIN actual de 4 dígitos.";
        } else if (step === 1) {
          titleEl.textContent = "Crea tu nuevo PIN";
          subEl.textContent = "Paso 2: Elige una nueva contraseña de 4 dígitos.";
        } else {
          titleEl.textContent = "Confirma tu nuevo PIN";
          subEl.textContent = "Paso 3: Vuelve a escribir los 4 dígitos para confirmar.";
        }
        if (stepsEl) {
          clearEl(stepsEl);
          var lbls = ["1. Actual", "2. Nuevo", "3. Confirmar"];
          for (var si = 0; si < lbls.length; si++) {
            var cls = "xv-pin-step" + (si === step ? " is-now" : (si < step ? " is-done" : ""));
            stepsEl.appendChild(el("span", cls, lbls[si]));
          }
        }
      }
    }

    function refreshBoxes(isErr) {
      for (var i = 0; i < 4; i++) {
        var bxEl = boxEls[i];
        clearEl(bxEl);
        bxEl.className = "xv-pin-box" + (isErr ? " is-error" : (i < digits.length ? " is-filled" : (i === digits.length ? " is-current" : "")));
        if (i < digits.length) {
          bxEl.appendChild(el("div", "xv-pin-dot"));
        }
      }
    }

    function showPinError(txt) {
      msgEl.className = "xv-pin-msg";
      msgEl.textContent = txt;
      refreshBoxes(true);
      setTimeout(function () {
        digits = "";
        refreshBoxes(false);
      }, 420);
    }

    function evaluatePin() {
      if (digits.length < 4) {
        msgEl.className = "xv-pin-msg";
        msgEl.textContent = "Completa los 4 dígitos.";
        return;
      }
      var curSaved = getSavedPin();
      if (mode === "unlock") {
        if (digits === curSaved) {
          _pinUnlockedUid = getCurrentTgAccountId();
          _pinModeActive = false;
          _pinKeyHandler = null;
          msgEl.className = "xv-pin-msg is-ok";
          msgEl.textContent = "✓ Acceso concedido";
          setTimeout(function () {
            if (typeof opts.onSuccess === "function") opts.onSuccess();
          }, 180);
        } else {
          showPinError("PIN incorrecto. Inténtalo de nuevo.");
        }
      } else if (mode === "reset") {
        if (digits === curSaved) {
          saveCustomPin(DEFAULT_PIN);
          _pinModeActive = false;
          _pinKeyHandler = null;
          if (typeof opts.onSuccess === "function") opts.onSuccess();
        } else {
          showPinError("PIN actual incorrecto.");
        }
      } else if (mode === "mode") {
        if (digits === curSaved) {
          _pinModeActive = false;
          _pinKeyHandler = null;
          msgEl.className = "xv-pin-msg is-ok";
          msgEl.textContent = "✓ PIN verificado";
          setTimeout(function () {
            if (typeof opts.onSuccess === "function") opts.onSuccess();
          }, 160);
        } else {
          showPinError("PIN actual incorrecto.");
        }
      } else if (mode === "change") {
        if (step === 0) {
          if (digits === curSaved) {
            step = 1;
            digits = "";
            msgEl.className = "xv-pin-msg is-ok";
            msgEl.textContent = "✓ PIN actual verificado";
            updateStepCopy();
            refreshBoxes(false);
          } else {
            showPinError("PIN actual incorrecto.");
          }
        } else if (step === 1) {
          newPinDraft = digits;
          step = 2;
          digits = "";
          msgEl.className = "xv-pin-msg";
          msgEl.textContent = "";
          updateStepCopy();
          refreshBoxes(false);
        } else {
          if (digits === newPinDraft) {
            saveCustomPin(newPinDraft);
            _pinModeActive = false;
            _pinKeyHandler = null;
            msgEl.className = "xv-pin-msg is-ok";
            msgEl.textContent = "✓ Nueva contraseña guardada";
            setTimeout(function () {
              if (typeof opts.onSuccess === "function") opts.onSuccess();
            }, 220);
          } else {
            step = 1;
            newPinDraft = "";
            showPinError("Los PIN no coinciden. Escribe el nuevo PIN otra vez.");
            updateStepCopy();
          }
        }
      }
    }

    function pushDigit(ch) {
      if (ch === "⌫") {
        if (digits.length > 0) {
          digits = digits.slice(0, -1);
          msgEl.textContent = "";
          refreshBoxes(false);
        }
        return;
      }
      if (ch === "✓") {
        evaluatePin();
        return;
      }
      if (/^\d$/.test(ch) && digits.length < 4) {
        digits += ch;
        msgEl.textContent = "";
        refreshBoxes(false);
        if (digits.length === 4) {
          setTimeout(evaluatePin, 140);
        }
      }
    }

    for (var ri = 0; ri < rows.length; ri++) {
      var rowEl = el("div", "xv-pin-row");
      for (var ci = 0; ci < rows[ri].length; ci++) {
        (function (ch) {
          var isFn = (ch === "⌫" || ch === "✓");
          var keyBtn = el("div", "xv-pin-key xv-focusable" + (isFn ? " is-fn" : ""), ch);
          if (ch === "1" && !firstKeyEl) firstKeyEl = keyBtn;
          keyBtn._activate = function () { pushDigit(ch); };
          keyBtn.onclick = keyBtn._activate;
          rowEl.appendChild(keyBtn);
        })(rows[ri][ci]);
      }
      pad.appendChild(rowEl);
    }

    card.appendChild(pad);
    wrap.appendChild(card);
    root.appendChild(wrap);

    _pinKeyHandler = function (code, key) {
      if (code >= 48 && code <= 57) { pushDigit(String(code - 48)); return true; }
      if (code >= 96 && code <= 105) { pushDigit(String(code - 96)); return true; }
      if (/^\d$/.test(key)) { pushDigit(key); return true; }
      return false;
    };

    updateStepCopy();
    refreshBoxes(false);
    if (firstKeyEl) setFocus(firstKeyEl);
  }

  function openPinFlow(mode, onDone) {
    _savedMainFocus = (w.__xuper && w.__xuper.state && w.__xuper.state.focus) || null;
    _pausedForPlayer = false;
    _detailOpen = false;
    _lastBackGuardTs = Date.now();
    _active = true;
    var root = ensureRoot();
    root.classList.add("is-open");
    renderPinScreen({
      mode: mode,
      onSuccess: function () {
        close();
        if (typeof _parentalPanelRefresh === "function") _parentalPanelRefresh();
        if (typeof onDone === "function") onDone(true);
      },
      onCancel: function () {
        close();
        if (typeof onDone === "function") onDone(false);
      }
    });
  }

  function buildParentalPanel(toastFn) {
    injectStyles();
    var panel = el("div", "settings-panel xv-par-wrap");
    var card = el("div", "xv-par-card");
    panel.appendChild(card);

    function paint() {
      clearEl(card);
      var oldModes = panel.querySelector(".xv-par-modes-box");
      if (oldModes && oldModes.parentNode) oldModes.parentNode.removeChild(oldModes);

      var isDef = isDefaultPin();
      var mode = getPinMode();

      card.appendChild(el("div", "xv-cr-badge", "Seguridad · Control Parental"));
      var title = el("div", "xv-cr-title");
      title.innerHTML = 'Control Parental <span class="xv-18-tag">+18</span>';
      card.appendChild(title);
      card.appendChild(el("div", "xv-cr-desc", "Protege el acceso al catálogo adulto (+18) con un PIN de 4 dígitos. La contraseña inicial se encuentra publicada en el canal oficial de Telegram y puedes cambiarla cuando quieras."));

      var stats = el("div", "xv-par-stats");
      var s1 = el("div", "xv-par-stat");
      s1.appendChild(el("div", "xv-par-stat-k", "Estado de contraseña"));
      s1.appendChild(el("div", "xv-par-stat-v", isDef ? "Inicial (Telegram)" : "Personalizada (••••)"));
      s1.appendChild(el("div", "xv-par-stat-s", isDef ? "Consulta la contraseña inicial en el canal de Telegram." : "Tu PIN personalizado está activo y protegido."));
      stats.appendChild(s1);

      var s2 = el("div", "xv-par-stat");
      s2.appendChild(el("div", "xv-par-stat-k", "Frecuencia actual"));
      s2.appendChild(el("div", "xv-par-stat-v", mode === "always" ? "Pedir siempre" : "Al iniciar la app"));
      s2.appendChild(el("div", "xv-par-stat-s", mode === "always" ? "Se solicita el PIN en cada ingreso a +18." : "Se solicita una sola vez por sesión al abrir la app."));
      stats.appendChild(s2);
      card.appendChild(stats);

      var actions = el("div", "xv-par-actions");

      var btnChange = el("div", "xv-par-btn focusable", "Cambiar contraseña (PIN)");
      btnChange._activate = function () {
        openPinFlow("change", function (ok) {
          if (ok && typeof toastFn === "function") toastFn("✓ Contraseña parental actualizada");
        });
      };
      btnChange.onclick = btnChange._activate;
      actions.appendChild(btnChange);

      var btnMode = el("div", "xv-par-btn focusable", mode === "always" ? "Cambiar a: Al iniciar la app" : "Cambiar a: Pedir siempre");
      btnMode._activate = function () {
        openPinFlow("mode", function (ok) {
          if (!ok) return;
          var next = getPinMode() === "always" ? "session" : "always";
          setPinMode(next);
          paint();
          var nextBtns = card.querySelectorAll(".xv-par-btn");
          if (nextBtns[1] && w.__xuper && typeof w.__xuper.focus === "function") w.__xuper.focus(nextBtns[1]);
          if (typeof toastFn === "function") {
            toastFn(next === "always" ? "Frecuencia actualizada: Pedir siempre" : "Frecuencia actualizada: Al iniciar la app");
          }
        });
      };
      btnMode.onclick = btnMode._activate;
      actions.appendChild(btnMode);

      if (!isDef) {
        var btnReset = el("div", "xv-par-btn focusable", "Restablecer PIN inicial");
        btnReset._activate = function () {
          openPinFlow("reset", function (ok) {
            if (ok && typeof toastFn === "function") toastFn("PIN restablecido al valor inicial");
          });
        };
        btnReset.onclick = btnReset._activate;
        actions.appendChild(btnReset);
      }

      card.appendChild(actions);

      /* Guía clara de cómo funciona cada modo de frecuencia */
      var modesBox = el("div", "xv-par-modes-box");
      modesBox.appendChild(el("div", "xv-par-modes-head", "Cómo funciona cada modo de bloqueo"));
      var mGrid = el("div", "xv-par-modes-grid");

      var m1 = el("div", "xv-par-mode-item" + (mode === "always" ? " is-on" : ""));
      var m1Top = el("div", "xv-par-mode-top");
      m1Top.appendChild(el("div", "xv-par-mode-name", "Pedir siempre"));
      if (mode === "always") m1Top.appendChild(el("span", "xv-par-mode-pill", "ACTIVO"));
      m1.appendChild(m1Top);
      m1.appendChild(el("div", "xv-par-mode-desc", "Solicita la contraseña cada vez que alguien intente ingresar al catálogo +18. Es la opción más segura para proteger el televisor."));
      mGrid.appendChild(m1);

      var m2 = el("div", "xv-par-mode-item" + (mode === "session" ? " is-on" : ""));
      var m2Top = el("div", "xv-par-mode-top");
      m2Top.appendChild(el("div", "xv-par-mode-name", "Al iniciar la app"));
      if (mode === "session") m2Top.appendChild(el("span", "xv-par-mode-pill", "ACTIVO"));
      m2.appendChild(m2Top);
      m2.appendChild(el("div", "xv-par-mode-desc", "Solicita la contraseña únicamente la primera vez que entras a +18; no volverá a pedirla mientras la app siga abierta, hasta que la cierres o reinicies."));
      mGrid.appendChild(m2);

      modesBox.appendChild(mGrid);
      panel.appendChild(modesBox);
    }

    _parentalPanelRefresh = paint;
    paint();
    return panel;
  }

  /* ========================================================================
   * CICLO DE VIDA Y TECLADO / CONTROL REMOTO
   * ======================================================================== */
  function open() {
    _savedMainFocus = (w.__xuper && w.__xuper.state && w.__xuper.state.focus) || null;
    _pausedForPlayer = false;
    _detailOpen = false;
    _pinModeActive = false;
    _pinKeyHandler = null;
    _lastBackGuardTs = Date.now();
    _active = true;
    var root = ensureRoot();
    root.classList.add("is-open");

    var isPrem = !!(w.XuperTgAuth && typeof w.XuperTgAuth.isPremium === "function" && w.XuperTgAuth.isPremium());
    function enterContentOrPin() {
      if (needsPinGate()) {
        renderPinScreen({
          mode: "unlock",
          onSuccess: function () { renderUnlockedShell(); },
          onCancel: function () { close(); }
        });
      } else {
        renderUnlockedShell();
      }
    }
    if (isPrem) {
      enterContentOrPin();
    } else {
      renderLockedGate("");
    }

    if (w.XuperTgAuth && typeof w.XuperTgAuth.refreshSession === "function") {
      w.XuperTgAuth.refreshSession(function (err, info) {
        if (!_active || _pausedForPlayer) return;
        if (info && info.revoked) {
          _pinModeActive = false;
          renderLockedGate(info.reason || "Tu sesión fue cerrada o esta TV fue desvinculada.");
          return;
        }
        if (info && typeof info.premium === "boolean") {
          if (info.premium && !isPrem) {
            enterContentOrPin();
          } else if (!info.premium && isPrem) {
            _pinModeActive = false;
            renderLockedGate("Tu acceso Premium fue desactivado en el servidor.");
          }
        }
      });
    }
  }

  function close() {
    if (_drawerOpen) closeLiveDrawer();
    if (_donateModalOpen) closeDonateProofModal();
    _detailOpen = false;
    _pinModeActive = false;
    _pinKeyHandler = null;
    _active = false;
    _pausedForPlayer = false;
    if (_detailEl) _detailEl.classList.remove("is-open");
    if (_rootEl) _rootEl.classList.remove("is-open");
    if (w.__xuper && typeof w.__xuper.focus === "function") {
      var backTarget = _savedMainFocus || d.querySelector(".xv-cr-open-btn");
      if (backTarget) w.__xuper.focus(backTarget);
    }
  }

  function resumeFromPlayer() {
    if (_drawerOpen) closeLiveDrawer();
    if (!_pausedForPlayer) return;
    _pausedForPlayer = false;
    _lastBackGuardTs = Date.now();
    _active = true;
    if (_rootEl) _rootEl.classList.add("is-open");
    if (_detailOpen && _detailEl) {
      _detailEl.classList.add("is-open");
      var playBtn = _detailEl.querySelector(".xv-det-play");
      if (playBtn) setFocus(playBtn);
      return;
    }
    if (_focusEl && _rootEl && _rootEl.contains(_focusEl)) {
      setFocus(_focusEl);
    } else {
      var list = getFocusableList();
      if (list.length) setFocus(list[0]);
    }
  }

  function handleKey(e) {
    if (!_active && !_drawerOpen) return false;
    var code = e.keyCode || e.which;
    var key = e.key || "";
    if (!code && key) {
      if (key === "ArrowLeft") code = 37;
      else if (key === "ArrowUp") code = 38;
      else if (key === "ArrowRight") code = 39;
      else if (key === "ArrowDown") code = 40;
      else if (key === "Enter") code = 13;
    }

    // 1. Drawer interno de canales +18 abierto sobre el reproductor
    if (_drawerOpen) {
      if (e.preventDefault) e.preventDefault();
      if (e.stopPropagation) e.stopPropagation();
      if (e.type === "keyup") return true;
      if (code === 461 || code === 10009 || code === 27 || code === 8 || code === 39 || key === "Back" || key === "GoBack" || key === "Escape") {
        var nowD = Date.now();
        if (nowD - _lastBackGuardTs < 350) return true;
        _lastBackGuardTs = nowD;
        closeLiveDrawer();
        return true;
      }
      if (code === 38 || code === 427) { setDrawerFocus(_drawerFocusIdx - 1); return true; }
      if (code === 40 || code === 428) { setDrawerFocus(_drawerFocusIdx + 1); return true; }
      if (code === 13) {
        var row = _drawerRows[_drawerFocusIdx];
        if (row && typeof row.onclick === "function") row.onclick();
        return true;
      }
      return true;
    }

    // 2. Botón Atrás (paso a paso: Detalle -> Catálogo +18 -> Configuración)
    if (code === 461 || code === 10009 || code === 27 || code === 8 || key === "Back" || key === "GoBack" || key === "Escape") {
      if (e.preventDefault) e.preventDefault();
      if (e.stopPropagation) e.stopPropagation();
      if (e.type === "keyup") return true;
      var nowTs = Date.now();
      if (nowTs - _lastBackGuardTs < 450) return true;
      _lastBackGuardTs = nowTs;
      if (_donateModalOpen) {
        closeDonateProofModal();
      } else if (_detailOpen) {
        closeVipDetail();
      } else {
        close();
      }
      return true;
    }

    if (e.type === "keyup") return true;

    if (_pinModeActive && typeof _pinKeyHandler === "function") {
      if (_pinKeyHandler(code, key)) {
        if (e.preventDefault) e.preventDefault();
        if (e.stopPropagation) e.stopPropagation();
        return true;
      }
    }

    if (code === 37) { if (e.preventDefault) e.preventDefault(); if (e.stopPropagation) e.stopPropagation(); moveFocus("left"); return true; }
    if (code === 38) { if (e.preventDefault) e.preventDefault(); if (e.stopPropagation) e.stopPropagation(); moveFocus("up"); return true; }
    if (code === 39) { if (e.preventDefault) e.preventDefault(); if (e.stopPropagation) e.stopPropagation(); moveFocus("right"); return true; }
    if (code === 40) { if (e.preventDefault) e.preventDefault(); if (e.stopPropagation) e.stopPropagation(); moveFocus("down"); return true; }
    if (code === 13) {
      if (e.preventDefault) e.preventDefault();
      if (e.stopPropagation) e.stopPropagation();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      if (_focusEl && typeof _focusEl._activate === "function") _focusEl._activate();
      return true;
    }
    return false;
  }

  /* Lazy CSS injection: injectStyles() se invoca bajo demanda en ensureRoot(), ensureDrawer() y buildParentalPanel() */

  w.XuperVip = {
    open: open,
    close: close,
    resumeFromPlayer: resumeFromPlayer,
    openLiveDrawer: openLiveDrawer,
    closeLiveDrawer: closeLiveDrawer,
    buildParentalPanel: buildParentalPanel,
    openPinFlow: openPinFlow,
    isActive: function () { return _active || _drawerOpen; },
    handleKey: handleKey
  };
})(typeof globalThis !== "undefined" ? globalThis : window, document);
