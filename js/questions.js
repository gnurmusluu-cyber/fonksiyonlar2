/**
 * Moorhuhn Kod Avı — 9. Sınıf Fonksiyon Çıktısı Soru Havuzu (40 Soru)
 * Her soru için kategori, dizi/metin bayrağı, doğru cevap, 3 çeldirici ve 1 cümlelik pedagojik ipucu içerir.
 */
window.Moorhuhn = window.Moorhuhn || {};

window.Moorhuhn.QUESTIONS = [
  // --- Karekök Makinesi (Sqrt) ---
  {
    id: 1,
    category: "Karekök (Sqrt)",
    isString: false,
    question: "Sqrt(16) = ?",
    answer: "4",
    distractors: ["8", "2", "16"],
    hint: "Sqrt(16) sayının karekökünü bulur: 4 × 4 = 16 olduğu için doğru tavuk 4 olmalıydı!"
  },
  {
    id: 2,
    category: "Karekök (Sqrt)",
    isString: false,
    question: "Sqrt(25) = ?",
    answer: "5",
    distractors: ["12.5", "50", "25"],
    hint: "Sqrt(25) karekök alır; 5 × 5 = 25 olduğu için doğru cevap 5 olmalıydı!"
  },
  {
    id: 3,
    category: "Karekök (Sqrt)",
    isString: false,
    question: "Sqrt(36) = ?",
    answer: "6",
    distractors: ["18", "9", "3"],
    hint: "Sqrt(36) ikiye bölmez, karekök alır: 6 × 6 = 36 olduğundan doğru tavuk 6 olmalıydı!"
  },
  {
    id: 4,
    category: "Karekök (Sqrt)",
    isString: false,
    question: "Sqrt(49) = ?",
    answer: "7",
    distractors: ["24.5", "14", "9"],
    hint: "7 × 7 = 49 olduğu için Sqrt(49) fonksiyonunun çıktısı 7 olmalıydı!"
  },
  {
    id: 5,
    category: "Karekök (Sqrt)",
    isString: false,
    question: "Sqrt(64) = ?",
    answer: "8",
    distractors: ["32", "16", "4"],
    hint: "Sqrt(64) sayının karekökünü verir; 8 × 8 = 64 olduğundan doğru tavuk 8 olmalıydı!"
  },
  {
    id: 6,
    category: "Karekök (Sqrt)",
    isString: false,
    question: "Sqrt(81) = ?",
    answer: "9",
    distractors: ["40.5", "27", "18"],
    hint: "9 × 9 = 81 olduğu için Sqrt(81) makinesinin çıktısı 9 olmalıydı!"
  },
  {
    id: 7,
    category: "Karekök (Sqrt)",
    isString: false,
    question: "Sqrt(100) = ?",
    answer: "10",
    distractors: ["50", "20", "25"],
    hint: "10 × 10 = 100 olduğundan Sqrt(100) çıktısı 10 olmalıydı!"
  },

  // --- Mutlak Değer Makinesi (Abs) ---
  {
    id: 8,
    category: "Mutlak Değer (Abs)",
    isString: false,
    question: "Abs(-6) = ?",
    answer: "6",
    distractors: ["-6", "0", "12"],
    hint: "Abs() negatif sayıyı pozitife çevirir (mutlak değer); Abs(-6) sonucu 6 olmalıydı!"
  },
  {
    id: 9,
    category: "Mutlak Değer (Abs)",
    isString: false,
    question: "Abs(-18) = ?",
    answer: "18",
    distractors: ["-18", "9", "81"],
    hint: "Abs(-18) sayının sıfıra uzaklığını yani pozitif değerini verir: doğru tavuk 18 olmalıydı!"
  },
  {
    id: 10,
    category: "Mutlak Değer (Abs)",
    isString: false,
    question: "Abs(-42) = ?",
    answer: "42",
    distractors: ["-42", "24", "21"],
    hint: "Mutlak değer (Abs) eksi işaretini kaldırır; Abs(-42) çıktısı 42 olmalıydı!"
  },
  {
    id: 11,
    category: "Mutlak Değer (Abs)",
    isString: false,
    question: "Abs(15) = ?",
    answer: "15",
    distractors: ["-15", "0", "5"],
    hint: "Pozitif sayının mutlak değeri kendisidir; Abs(15) sonucu yine 15 olmalıydı!"
  },

  // --- Tam Kısım Alma Makinesi (Integer — Yuvarlama yapmaz) ---
  {
    id: 12,
    category: "Tam Kısım (Integer)",
    isString: false,
    question: "Integer(6.7689) = ?",
    answer: "6",
    distractors: ["7", "6.7", "67"],
    hint: "Integer() yuvarlama yapmaz, ondalık kısmı atıp sadece tam kısmı alır: doğru cevap 6 olmalıydı!"
  },
  {
    id: 13,
    category: "Tam Kısım (Integer)",
    isString: false,
    question: "Integer(9.95) = ?",
    answer: "9",
    distractors: ["10", "9.9", "99"],
    hint: "Integer(9.95) yukarı yuvarlamaz, noktadan sonrasını keser: doğru tavuk 9 olmalıydı!"
  },
  {
    id: 14,
    category: "Tam Kısım (Integer)",
    isString: false,
    question: "Integer(14.89) = ?",
    answer: "14",
    distractors: ["15", "14.8", "1"],
    hint: "Integer() yalnızca tam sayı kısmını alır; 14.89 için doğru çıktı 14 olmalıydı!"
  },
  {
    id: 15,
    category: "Tam Kısım (Integer)",
    isString: false,
    question: "Integer(3.14) = ?",
    answer: "3",
    distractors: ["4", "3.1", "14"],
    hint: "Integer(3.14) kesirli kısmı atar ve tam kısmı döndürür: doğru cevap 3 olmalıydı!"
  },

  // --- Toplama ve Ortalama Makineleri (Sum ve Average) ---
  {
    id: 16,
    category: "Toplama (Sum)",
    isString: false,
    question: "Sum(3, 5, 8) = ?",
    answer: "16",
    distractors: ["15", "120", "8"],
    hint: "Sum() verilen tüm sayıları toplar: 3 + 5 + 8 = 16 olduğu için doğru tavuk 16 olmalıydı!"
  },
  {
    id: 17,
    category: "Toplama (Sum)",
    isString: false,
    question: "Sum(10, 25, 15) = ?",
    answer: "50",
    distractors: ["40", "25", "100"],
    hint: "Sum(10, 25, 15) toplamı 10 + 25 + 15 = 50 olduğu için doğru cevap 50 olmalıydı!"
  },
  {
    id: 18,
    category: "Toplama (Sum)",
    isString: false,
    question: "Sum(7, 8, 9, 6) = ?",
    answer: "30",
    distractors: ["28", "32", "24"],
    hint: "7 + 8 + 9 + 6 = 30 olduğu için Sum(7, 8, 9, 6) çıktısı 30 olmalıydı!"
  },
  {
    id: 19,
    category: "Ortalama (Average)",
    isString: false,
    question: "Average(12, 24, 6) = ?",
    answer: "14",
    distractors: ["42", "12", "24"],
    hint: "Average() sayıları toplayıp adedine böler: (12 + 24 + 6) ÷ 3 = 14 olmalıydı!"
  },
  {
    id: 20,
    category: "Ortalama (Average)",
    isString: false,
    question: "Average(10, 20, 30) = ?",
    answer: "20",
    distractors: ["60", "15", "30"],
    hint: "(10 + 20 + 30) ÷ 3 = 20 olduğundan Average(10, 20, 30) çıktısı 20 olmalıydı!"
  },
  {
    id: 21,
    category: "Ortalama (Average)",
    isString: false,
    question: "Average(50, 70, 90) = ?",
    answer: "70",
    distractors: ["210", "60", "80"],
    hint: "(50 + 70 + 90) ÷ 3 = 210 ÷ 3 = 70 olduğu için doğru tavuk 70 olmalıydı!"
  },
  {
    id: 22,
    category: "Ortalama (Average)",
    isString: false,
    question: "Average(40, 60) = ?",
    answer: "50",
    distractors: ["100", "40", "60"],
    hint: "İki sayının ortalaması (40 + 60) ÷ 2 = 50 olduğu için doğru cevap 50 olmalıydı!"
  },

  // --- Karakter Sayıcı Makinesi (Length) ---
  {
    id: 23,
    category: "Uzunluk (Length)",
    isString: true,
    question: 'Length("Yasemin") = ?',
    answer: "7",
    distractors: ["6", "8", '"Yas"'],
    hint: 'Length() metindeki karakter sayısını sayar: "Yasemin" 7 harfli olduğu için cevap 7 olmalıydı!'
  },
  {
    id: 24,
    category: "Uzunluk (Length)",
    isString: true,
    question: 'Length("MARDİN") = ?',
    answer: "6",
    distractors: ["5", "7", '"MAR"'],
    hint: '"MARDİN" kelimesinde 6 harf bulunduğu için Length("MARDİN") çıktısı 6 olmalıydı!'
  },
  {
    id: 25,
    category: "Uzunluk (Length)",
    isString: true,
    question: 'Length("Bilişim") = ?',
    answer: "7",
    distractors: ["6", "8", "5"],
    hint: '"Bilişim" kelimesi 7 karakterden oluştuğu için doğru tavuk 7 olmalıydı!'
  },
  {
    id: 26,
    category: "Uzunluk (Length)",
    isString: true,
    question: 'Length("Kodlama") = ?',
    answer: "7",
    distractors: ["6", "8", "9"],
    hint: 'Length("Kodlama") metindeki toplam harf sayısını verir: K-o-d-l-a-m-a = 7 olmalıydı!'
  },

  // --- Soldan, Sağdan ve Ortadan Harf Kesme (Left, Right, Mid) ---
  {
    id: 27,
    category: "Soldan Kesme (Left)",
    isString: true,
    question: 'Left("Yasemin", 3) = ?',
    answer: '"Yas"',
    distractors: ['"min"', '"sem"', '"Yase"'],
    hint: 'Left("Yasemin", 3) soldan ilk 3 harfi alır, doğru tavuk "Yas" olmalıydı!'
  },
  {
    id: 28,
    category: "Soldan Kesme (Left)",
    isString: true,
    question: 'Left("Bilgisayar", 5) = ?',
    answer: '"Bilgi"',
    distractors: ['"sayar"', '"Bilgis"', '"lgisa"'],
    hint: 'Left("Bilgisayar", 5) soldan ilk 5 harfi keser, doğru tavuk "Bilgi" olmalıydı!'
  },
  {
    id: 29,
    category: "Soldan Kesme (Left)",
    isString: true,
    question: 'Left("İstanbul", 4) = ?',
    answer: '"İsta"',
    distractors: ['"nbul"', '"stan"', '"İst"'],
    hint: 'Left("İstanbul", 4) baştan ilk 4 harfi alır, doğru cevap "İsta" olmalıydı!'
  },
  {
    id: 30,
    category: "Sağdan Kesme (Right)",
    isString: true,
    question: 'Right("Yasemin", 4) = ?',
    answer: '"emin"',
    distractors: ['"Yase"', '"semi"', '"min"'],
    hint: 'Right("Yasemin", 4) sağdan (sondan) son 4 harfi alır, doğru tavuk "emin" olmalıydı!'
  },
  {
    id: 31,
    category: "Sağdan Kesme (Right)",
    isString: true,
    question: 'Right("Türkiye", 4) = ?',
    answer: '"kiye"',
    distractors: ['"Türk"', '"ürki"', '"iye"'],
    hint: 'Right("Türkiye", 4) metnin sonundan 4 harf alır, doğru cevap "kiye" olmalıydı!'
  },
  {
    id: 32,
    category: "Sağdan Kesme (Right)",
    isString: true,
    question: 'Right("Algoritma", 5) = ?',
    answer: '"ritma"',
    distractors: ['"Algor"', '"gorit"', '"itma"'],
    hint: 'Right("Algoritma", 5) sağdan son 5 harfi alır, doğru tavuk "ritma" olmalıydı!'
  },
  {
    id: 33,
    category: "Ortadan Kesme (Mid)",
    isString: true,
    question: 'Mid("Yasemin", 3, 3) = ?',
    answer: '"sem"',
    distractors: ['"Yas"', '"emi"', '"ase"'],
    hint: 'Mid("Yasemin", 3, 3) 3. harften ("s") başlayıp 3 harf alır, doğru tavuk "sem" olmalıydı!'
  },
  {
    id: 34,
    category: "Ortadan Kesme (Mid)",
    isString: true,
    question: 'Mid("Bilgisayar", 6, 3) = ?',
    answer: '"say"',
    distractors: ['"Bil"', '"yar"', '"gis"'],
    hint: 'Mid("Bilgisayar", 6, 3) 6. harften ("s") başlayarak 3 harf alır, doğru cevap "say" olmalıydı!'
  },

  // --- Dönüştürme, Yardımcı ve Karma Makineler ---
  {
    id: 35,
    category: "Dönüştürme (Value)",
    isString: false,
    question: 'Value("65.21") = ?',
    answer: "+65.21 (Sayı)",
    distractors: ['"65.21" (Metin)', "65", "21"],
    hint: 'Value() tırnak içindeki metni gerçek sayıya dönüştürür: doğru tavuk +65.21 (Sayı) olmalıydı!'
  },
  {
    id: 36,
    category: "Dönüştürme (String)",
    isString: true,
    question: "String(+48.50) = ?",
    answer: '"48.50" (Metin)',
    distractors: ["48.50 (Sayı)", "48", '"50"'],
    hint: 'String() sayıyı metne (karakter dizisine) çevirir: doğru tavuk "48.50" (Metin) olmalıydı!'
  },
  {
    id: 37,
    category: "Karma Fonksiyon",
    isString: false,
    question: "s = -64 iken Sqrt(Abs(s)) = ?",
    answer: "8",
    distractors: ["-8", "64", "-64"],
    hint: "Önce içteki Abs(-64) = 64 çalışır, sonra Sqrt(64) = 8 bulunur; doğru tavuk 8 olmalıydı!"
  },
  {
    id: 38,
    category: "Yardımcı (Random)",
    isString: false,
    question: "Random makinesi hangi aralıkta sayı üretir?",
    answer: "0 ile 1 arası",
    distractors: ["1 ile 10 arası", "0 ile 100 arası", "-1 ile 0 arası"],
    hint: "Random fonksiyonu her zaman 0 ile 1 arasında rastgele ondalıklı sayı üretir!"
  },
  {
    id: 39,
    category: "Yardımcı (Time)",
    isString: false,
    question: "Bilgisayarın o anki saatini hangi fonksiyon verir?",
    answer: "Time",
    distractors: ["Date", "Clock", "Random"],
    hint: "Date tarihi verirken, bilgisayarın o anki saatini Time fonksiyonu verir!"
  },
  {
    id: 40,
    category: "Fonksiyon Kavramı",
    isString: false,
    question: "Sqrt(49) ifadesinde parantez içindeki 49 sayısına ne ad verilir?",
    answer: "Parametre",
    distractors: ["Sabit", "Çıktı", "Operatör"],
    hint: "Fonksiyon makinesinin parantezi içine verilen girdi değerine Parametre denir!"
  }
];

/**
 * 40 soruluk havuzdan her oyun için dengeli ve benzersiz 12 soru seçer.
 * Kelime Avcısı rozeti için en az 3 metin/dizi sorusu bulunmasını garanti eder.
 */
window.Moorhuhn.pickGameQuestions = function (count = 12) {
  const shuffle = (arr) => {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const all = window.Moorhuhn.QUESTIONS;
  const stringQs = shuffle(all.filter((q) => q.isString));
  const otherQs = shuffle(all.filter((q) => !q.isString));

  // En az 3-4 dizi/metin sorusu ve çeşitli kategorilerden 12 benzersiz soru
  const pickedStrings = stringQs.slice(0, 4);
  const pickedOthers = otherQs.slice(0, count - pickedStrings.length);
  return shuffle([...pickedStrings, ...pickedOthers]);
};
