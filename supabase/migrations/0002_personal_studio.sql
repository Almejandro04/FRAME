-- FRAME #5: a private, single-room personal gallery, server-verified catalog and atomic saves.
-- Does not enable publication (#6). No user-supplied metadata, URLs, or owner IDs.
begin;
create schema if not exists frame_private;
revoke all on schema frame_private from public, anon, authenticated;
create table frame_private.catalog_works (
  work_key text primary key,
  provider text not null check (provider in ('met','cleveland')),
  provider_work_id text not null,
  title text not null, artist text not null, date_label text not null,
  medium text not null, dimensions text not null, credit_line text not null,
  accession_number text not null, image_url text not null, source_url text not null,
  image_width integer not null check (image_width > 0),
  image_height integer not null check (image_height > 0),
  unique(provider, provider_work_id),
  constraint catalog_works_canonical_key_check check (work_key = provider || ':' || provider_work_id)
);
revoke all on frame_private.catalog_works from public, anon, authenticated;
-- Catalog generated only from frozen, verified local files.
insert into frame_private.catalog_works
select * from jsonb_to_recordset($frame_seed$[
  {
    "work_key": "met:436535",
    "provider": "met",
    "provider_work_id": "436535",
    "title": "Wheat Field with Cypresses",
    "artist": "Vincent van Gogh",
    "date_label": "1889",
    "medium": "Oil on canvas",
    "dimensions": "28 13/16 × 36 3/4 in. (73.2 × 93.4 cm)",
    "credit_line": "Purchase, The Annenberg Foundation Gift, 1993",
    "accession_number": "1993.132",
    "image_url": "/art/art-436535.jpg",
    "source_url": "https://www.metmuseum.org/art/collection/search/436535",
    "image_width": 599,
    "image_height": 477
  },
  {
    "work_key": "met:436525",
    "provider": "met",
    "provider_work_id": "436525",
    "title": "Bouquet of Flowers in a Vase",
    "artist": "Vincent van Gogh",
    "date_label": "1890",
    "medium": "Oil on canvas",
    "dimensions": "25 5/8 × 21 1/4 in. (65.1 × 54 cm)",
    "credit_line": "The Walter H. and Leonore Annenberg Collection, Gift of Walter H. and Leonore Annenberg, 1993, Bequest of Walter H. Annenberg, 2002",
    "accession_number": "1993.400.4",
    "image_url": "/art/art-436525.jpg",
    "source_url": "https://www.metmuseum.org/art/collection/search/436525",
    "image_width": 520,
    "image_height": 624
  },
  {
    "work_key": "met:435882",
    "provider": "met",
    "provider_work_id": "435882",
    "title": "Still Life with Apples and a Pot of Primroses",
    "artist": "Paul Cézanne",
    "date_label": "ca. 1890",
    "medium": "Oil on canvas",
    "dimensions": "28 3/4 × 36 3/8 in. (73 × 92.4 cm)",
    "credit_line": "Bequest of Sam A. Lewisohn, 1951",
    "accession_number": "51.112.1",
    "image_url": "/art/art-435882.jpg",
    "source_url": "https://www.metmuseum.org/art/collection/search/435882",
    "image_width": 600,
    "image_height": 476
  },
  {
    "work_key": "met:436529",
    "provider": "met",
    "provider_work_id": "436529",
    "title": "L'Arlésienne: Madame Joseph-Michel Ginoux (Marie Julien, 1848–1911)",
    "artist": "Vincent van Gogh",
    "date_label": "1888–89",
    "medium": "Oil on canvas",
    "dimensions": "36 × 29 in. (91.4 × 73.7 cm)",
    "credit_line": "Bequest of Sam A. Lewisohn, 1951",
    "accession_number": "51.112.3",
    "image_url": "/art/art-436529.jpg",
    "source_url": "https://www.metmuseum.org/art/collection/search/436529",
    "image_width": 496,
    "image_height": 624
  },
  {
    "work_key": "met:437460",
    "provider": "met",
    "provider_work_id": "437460",
    "title": "A Canal in Venice",
    "artist": "Martín Rico y Ortega",
    "date_label": "1879",
    "medium": "Oil on canvas",
    "dimensions": "19 3/4 x 26 3/4 in. (50.2 x 67.9 cm)",
    "credit_line": "Catharine Lorillard Wolfe Collection, Bequest of Catharine Lorillard Wolfe, 1887",
    "accession_number": "87.15.57",
    "image_url": "/art/catalog/met-437460.jpg",
    "source_url": "https://www.metmuseum.org/art/collection/search/437460",
    "image_width": 599,
    "image_height": 451
  },
  {
    "work_key": "cleveland:136760",
    "provider": "cleveland",
    "provider_work_id": "136760",
    "title": "Saint-Mammès, Loing Canal",
    "artist": "Alfred Sisley",
    "date_label": "1885",
    "medium": "oil on fabric",
    "dimensions": "Unframed: 46.6 x 55.8 cm (18 3/8 x 21 15/16 in.)",
    "credit_line": "Gift of Mr. and Mrs. Lewis B. Williams from The Blair Trust",
    "accession_number": "1961.262",
    "image_url": "/art/catalog/cleveland-136760.jpg",
    "source_url": "https://clevelandart.org/art/1961.262",
    "image_width": 750,
    "image_height": 627
  },
  {
    "work_key": "cleveland:169767",
    "provider": "cleveland",
    "provider_work_id": "169767",
    "title": "Canal in Autumn (Gisors)",
    "artist": "Henri Le Sidaner",
    "date_label": "1913",
    "medium": "oil on canvas",
    "dimensions": "Unframed: 53.3 x 63.5 cm (21 x 25 in.)",
    "credit_line": "Bequest of Dr. Paul J. Vignos Jr.",
    "accession_number": "2011.73",
    "image_url": "/art/catalog/cleveland-169767.jpg",
    "source_url": "https://clevelandart.org/art/2011.73",
    "image_width": 800,
    "image_height": 663
  },
  {
    "work_key": "cleveland:141166",
    "provider": "cleveland",
    "provider_work_id": "141166",
    "title": "Herengracht, Amsterdam",
    "artist": "Jan Wijnants",
    "date_label": "c. 1661",
    "medium": "oil on canvas",
    "dimensions": "Framed: 87 x 101 x 9.2 cm (34 1/4 x 39 3/4 x 3 5/8 in.); Unframed: 67.2 x 81.6 cm (26 7/16 x 32 1/8 in.)",
    "credit_line": "Gift of Harry D. Kendrick",
    "accession_number": "1964.419",
    "image_url": "/art/catalog/cleveland-141166.jpg",
    "source_url": "https://clevelandart.org/art/1964.419",
    "image_width": 750,
    "image_height": 613
  },
  {
    "work_key": "met:438100",
    "provider": "met",
    "provider_work_id": "438100",
    "title": "The Grand Canal, Venice, Looking South toward the Rialto Bridge",
    "artist": "Canaletto (Giovanni Antonio Canal)",
    "date_label": "1730s",
    "medium": "Oil on canvas",
    "dimensions": "18 1/4 × 30 1/2 in. (46.4 × 77.5 cm)",
    "credit_line": "Bequest of Mrs. Charles Wrightsman, 2019",
    "accession_number": "2019.141.2",
    "image_url": "/art/catalog/met-438100.jpg",
    "source_url": "https://www.metmuseum.org/art/collection/search/438100",
    "image_width": 599,
    "image_height": 366
  },
  {
    "work_key": "met:438102",
    "provider": "met",
    "provider_work_id": "438102",
    "title": "The Grand Canal, Venice, Looking Southeast, with the Campo della Carità to the Right",
    "artist": "Canaletto (Giovanni Antonio Canal)",
    "date_label": "1730s",
    "medium": "Oil on canvas",
    "dimensions": "18 1/2 × 30 5/8 in. (47 × 77.8 cm)",
    "credit_line": "Bequest of Mrs. Charles Wrightsman, 2019",
    "accession_number": "2019.141.4",
    "image_url": "/art/catalog/met-438102.jpg",
    "source_url": "https://www.metmuseum.org/art/collection/search/438102",
    "image_width": 599,
    "image_height": 369
  },
  {
    "work_key": "cleveland:140441",
    "provider": "cleveland",
    "provider_work_id": "140441",
    "title": "Distant View of Tiger Hill from the Canal Mooring, from Twelve Views of Tiger Hill, Suzhou",
    "artist": "Shen Zhou",
    "date_label": "after 1490",
    "medium": "Album leaf; ink on paper or ink and slight color on paper",
    "dimensions": "Image: 31.5 x 40.6 cm (12 3/8 x 16 in.); Overall: 36.5 x 49.9 cm (14 3/8 x 19 5/8 in.)",
    "credit_line": "Leonard C. Hanna Jr. Fund",
    "accession_number": "1964.371.1",
    "image_url": "/art/catalog/cleveland-140441.jpg",
    "source_url": "https://clevelandart.org/art/1964.371.1",
    "image_width": 800,
    "image_height": 629
  },
  {
    "work_key": "cleveland:136510",
    "provider": "cleveland",
    "provider_work_id": "136510",
    "title": "Water Lilies (Agapanthus)",
    "artist": "Claude Monet",
    "date_label": "c. 1915–26",
    "medium": "oil on canvas",
    "dimensions": "Framed: 204.9 x 430.3 x 6 cm (80 11/16 x 169 7/16 x 2 3/8 in.); Unframed: 201.3 x 425.6 cm (79 1/4 x 167 9/16 in.)",
    "credit_line": "John L. Severance Fund and an anonymous gift",
    "accession_number": "1960.81",
    "image_url": "/art/catalog/cleveland-136510.jpg",
    "source_url": "https://clevelandart.org/art/1960.81",
    "image_width": 800,
    "image_height": 372
  },
  {
    "work_key": "cleveland:92844",
    "provider": "cleveland",
    "provider_work_id": "92844",
    "title": "Blessing of a Yacht on the Belon River",
    "artist": "Maurice Denis",
    "date_label": "1899",
    "medium": "oil on canvas",
    "dimensions": "Unframed: 75 x 80 cm (29 1/2 x 31 1/2 in.)",
    "credit_line": "Nancy F. and Joseph P. Keithley Collection Gift",
    "accession_number": "2020.110",
    "image_url": "/art/catalog/cleveland-92844.jpg",
    "source_url": "https://clevelandart.org/art/2020.110",
    "image_width": 800,
    "image_height": 748
  },
  {
    "work_key": "cleveland:147464",
    "provider": "cleveland",
    "provider_work_id": "147464",
    "title": "Castle on a River",
    "artist": "Salomon van Ruysdael",
    "date_label": "1644",
    "medium": "oil on wood",
    "dimensions": "Framed: 57 x 79 x 5.5 cm (22 7/16 x 31 1/8 x 2 3/16 in.); Unframed: 39.3 x 60.5 cm (15 1/2 x 23 13/16 in.)",
    "credit_line": "Mr. and Mrs. William H. Marlatt Fund",
    "accession_number": "1973.2",
    "image_url": "/art/catalog/cleveland-147464.jpg",
    "source_url": "https://clevelandart.org/art/1973.2",
    "image_width": 800,
    "image_height": 521
  },
  {
    "work_key": "met:437307",
    "provider": "met",
    "provider_work_id": "437307",
    "title": "Poplars, Eragny",
    "artist": "Camille Pissarro",
    "date_label": "1895",
    "medium": "Oil on canvas",
    "dimensions": "36 1/2 x 25 1/2 in. (92.7 x 64.8 cm)",
    "credit_line": "Bequest of Miss Adelaide Milton de Groot (1876-1967), 1967",
    "accession_number": "67.187.93",
    "image_url": "/art/catalog/met-437307.jpg",
    "source_url": "https://www.metmuseum.org/art/collection/search/437307",
    "image_width": 445,
    "image_height": 624
  },
  {
    "work_key": "met:436528",
    "provider": "met",
    "provider_work_id": "436528",
    "title": "Irises",
    "artist": "Vincent van Gogh",
    "date_label": "1890",
    "medium": "Oil on canvas",
    "dimensions": "29 x 36 1/4 in. (73.7 x 92.1 cm)",
    "credit_line": "Gift of Adele R. Levy, 1958",
    "accession_number": "58.187",
    "image_url": "/art/catalog/met-436528.jpg",
    "source_url": "https://www.metmuseum.org/art/collection/search/436528",
    "image_width": 599,
    "image_height": 475
  },
  {
    "work_key": "cleveland:127953",
    "provider": "cleveland",
    "provider_work_id": "127953",
    "title": "The Garden of the Rousseau Family",
    "artist": "James Ensor",
    "date_label": "1885",
    "medium": "oil on fabric",
    "dimensions": "Framed: 96.2 x 82.6 x 9.3 cm (37 7/8 x 32 1/2 x 3 11/16 in.); Unframed: 75.5 x 61 cm (29 3/4 x 24 in.)",
    "credit_line": "Gift of Leonard C. Hanna Jr.",
    "accession_number": "1950.582",
    "image_url": "/art/catalog/cleveland-127953.jpg",
    "source_url": "https://clevelandart.org/art/1950.582",
    "image_width": 644,
    "image_height": 800
  },
  {
    "work_key": "cleveland:130457",
    "provider": "cleveland",
    "provider_work_id": "130457",
    "title": "Under the Trees (from \"The Public Gardens\")",
    "artist": "Édouard Vuillard",
    "date_label": "1894",
    "medium": "distemper on fabric",
    "dimensions": "Framed: 229.9 x 113 x 11.4 cm (90 1/2 x 44 1/2 x 4 1/2 in.); Unframed: 214.2 x 96.3 cm (84 5/16 x 37 15/16 in.)",
    "credit_line": "Gift of the Hanna Fund",
    "accession_number": "1953.212",
    "image_url": "/art/catalog/cleveland-130457.jpg",
    "source_url": "https://clevelandart.org/art/1953.212",
    "image_width": 362,
    "image_height": 800
  },
  {
    "work_key": "met:436814",
    "provider": "met",
    "provider_work_id": "436814",
    "title": "Italian Garden",
    "artist": "Friedrich August von Kaulbach",
    "date_label": "1894",
    "medium": "Oil on canvas",
    "dimensions": "19 3/8 x 25 3/8 in. (49.2 x 64.5 cm)",
    "credit_line": "Reisinger Fund, 1916",
    "accession_number": "16.148.3",
    "image_url": "/art/catalog/met-436814.jpg",
    "source_url": "https://www.metmuseum.org/art/collection/search/436814",
    "image_width": 599,
    "image_height": 461
  },
  {
    "work_key": "met:437096",
    "provider": "met",
    "provider_work_id": "437096",
    "title": "Garden Scene",
    "artist": "Jean-François Millet",
    "date_label": "1854",
    "medium": "Oil on canvas",
    "dimensions": "6 3/4 x 8 3/8 in. (17.1 x 21.3 cm)",
    "credit_line": "Bequest of Maria DeWitt Jesup, from the collection of her husband, Morris K. Jesup, 1914",
    "accession_number": "15.30.24",
    "image_url": "/art/catalog/met-437096.jpg",
    "source_url": "https://www.metmuseum.org/art/collection/search/437096",
    "image_width": 599,
    "image_height": 464
  },
  {
    "work_key": "met:437462",
    "provider": "met",
    "provider_work_id": "437462",
    "title": "A Spanish Garden",
    "artist": "Martín Rico y Ortega",
    "date_label": "1871",
    "medium": "Oil on canvas",
    "dimensions": "24 x 15 1/4 in. (61 x 38.7 cm)",
    "credit_line": "Bequest of Stephen Whitney Phoenix, 1881",
    "accession_number": "81.1.666",
    "image_url": "/art/catalog/met-437462.jpg",
    "source_url": "https://www.metmuseum.org/art/collection/search/437462",
    "image_width": 402,
    "image_height": 624
  },
  {
    "work_key": "cleveland:130391",
    "provider": "cleveland",
    "provider_work_id": "130391",
    "title": "Spring Flowers",
    "artist": "Claude Monet",
    "date_label": "1864",
    "medium": "oil on canvas",
    "dimensions": "Framed: 144.5 x 117.2 x 12.1 cm (56 7/8 x 46 1/8 x 4 3/4 in.); Unframed: 116.8 x 90.5 cm (46 x 35 5/8 in.)",
    "credit_line": "Gift of the Hanna Fund",
    "accession_number": "1953.155",
    "image_url": "/art/catalog/cleveland-130391.jpg",
    "source_url": "https://clevelandart.org/art/1953.155",
    "image_width": 609,
    "image_height": 800
  },
  {
    "work_key": "cleveland:149605",
    "provider": "cleveland",
    "provider_work_id": "149605",
    "title": "Paintings after Ancient Masters: Scholars in a Garden",
    "artist": "Chen Hongshou",
    "date_label": "1598–1652",
    "medium": "album leaf; ink and color on silk",
    "dimensions": "Overall: 30.2 x 26.7 cm (11 7/8 x 10 1/2 in.)",
    "credit_line": "John L. Severance Fund",
    "accession_number": "1979.27.1.1",
    "image_url": "/art/catalog/cleveland-149605.jpg",
    "source_url": "https://clevelandart.org/art/1979.27.1.1",
    "image_width": 695,
    "image_height": 800
  },
  {
    "work_key": "cleveland:444412",
    "provider": "cleveland",
    "provider_work_id": "444412",
    "title": "Flowers and Trees of the Four Seasons",
    "artist": "Watanabe Shikō",
    "date_label": "early-mid 1700s",
    "medium": "Pair of six-panel folding screens; ink, color, gold, silver, and gilding on paper",
    "dimensions": "Painting (each): 155 x 368.5 cm (61 x 145 1/16 in.)",
    "credit_line": "Severance and Greta Millikin Purchase Fund",
    "accession_number": "2021.132",
    "image_url": "/art/catalog/cleveland-444412.jpg",
    "source_url": "https://clevelandart.org/art/2021.132",
    "image_width": 800,
    "image_height": 746
  },
  {
    "work_key": "cleveland:173542",
    "provider": "cleveland",
    "provider_work_id": "173542",
    "title": "Harvest on the Roman Campagna",
    "artist": "John Gadsby Chapman",
    "date_label": "1868",
    "medium": "oil on canvas",
    "dimensions": "Unframed: 35.5 x 91.4 cm (14 x 36 in.)",
    "credit_line": "Hinman B. Hurlbut Collection",
    "accession_number": "1915.688",
    "image_url": "/art/catalog/cleveland-173542.jpg",
    "source_url": "https://clevelandart.org/art/1915.688",
    "image_width": 800,
    "image_height": 309
  },
  {
    "work_key": "cleveland:118116",
    "provider": "cleveland",
    "provider_work_id": "118116",
    "title": "Harvest Time",
    "artist": "George Inness",
    "date_label": "1864",
    "medium": "oil on canvas",
    "dimensions": "Unframed: 56.5 x 76.8 cm (22 1/4 x 30 1/4 in.)",
    "credit_line": "Gift of Mrs. Henry White Cannon",
    "accession_number": "1939.234",
    "image_url": "/art/catalog/cleveland-118116.jpg",
    "source_url": "https://clevelandart.org/art/1939.234",
    "image_width": 800,
    "image_height": 585
  },
  {
    "work_key": "cleveland:108806",
    "provider": "cleveland",
    "provider_work_id": "108806",
    "title": "The Apple Gatherers",
    "artist": "Karl Anderson",
    "date_label": "1912",
    "medium": "oil on canvas",
    "dimensions": "Unframed: 134 x 127.6 cm (52 3/4 x 50 1/4 in.)",
    "credit_line": "Bequest of Ralph King",
    "accession_number": "1926.485",
    "image_url": "/art/catalog/cleveland-108806.jpg",
    "source_url": "https://clevelandart.org/art/1926.485",
    "image_width": 765,
    "image_height": 800
  },
  {
    "work_key": "cleveland:148215",
    "provider": "cleveland",
    "provider_work_id": "148215",
    "title": "Landscape with Haywain",
    "artist": "Worthington Whittredge",
    "date_label": "1861",
    "medium": "oil on canvas",
    "dimensions": "Framed: 65.5 x 103 x 12.5 cm (25 13/16 x 40 9/16 x 4 15/16 in.); Unframed: 40.2 x 78 cm (15 13/16 x 30 11/16 in.)",
    "credit_line": "Mr. and Mrs. William H. Marlatt Fund",
    "accession_number": "1975.20",
    "image_url": "/art/catalog/cleveland-148215.jpg",
    "source_url": "https://clevelandart.org/art/1975.20",
    "image_width": 800,
    "image_height": 412
  },
  {
    "work_key": "met:436882",
    "provider": "met",
    "provider_work_id": "436882",
    "title": "The Grape Harvest",
    "artist": "Léon-Augustin Lhermitte",
    "date_label": "1884",
    "medium": "Oil on canvas",
    "dimensions": "99 x 82 5/8 in. (251.5 x 209.9 cm)",
    "credit_line": "Gift of William Schaus, 1887",
    "accession_number": "87.22.2",
    "image_url": "/art/catalog/met-436882.jpg",
    "source_url": "https://www.metmuseum.org/art/collection/search/436882",
    "image_width": 523,
    "image_height": 625
  },
  {
    "work_key": "met:437097",
    "provider": "met",
    "provider_work_id": "437097",
    "title": "Haystacks: Autumn",
    "artist": "Jean-François Millet",
    "date_label": "ca. 1874",
    "medium": "Oil on canvas",
    "dimensions": "33 1/2 x 43 3/8 in. (85.1 x 110.2 cm)",
    "credit_line": "Bequest of Lillian S. Timken, 1959",
    "accession_number": "60.71.12",
    "image_url": "/art/catalog/met-437097.jpg",
    "source_url": "https://www.metmuseum.org/art/collection/search/437097",
    "image_width": 599,
    "image_height": 468
  },
  {
    "work_key": "cleveland:149422",
    "provider": "cleveland",
    "provider_work_id": "149422",
    "title": "The Wheat Field",
    "artist": "George Inness",
    "date_label": "c. 1875–77",
    "medium": "oil on canvas",
    "dimensions": "Unframed: 50.8 x 76 cm (20 x 29 15/16 in.)",
    "credit_line": "Gift of Mr. and Mrs. Robert S. Copelin",
    "accession_number": "1978.74",
    "image_url": "/art/catalog/cleveland-149422.jpg",
    "source_url": "https://clevelandart.org/art/1978.74",
    "image_width": 800,
    "image_height": 528
  },
  {
    "work_key": "cleveland:106093",
    "provider": "cleveland",
    "provider_work_id": "106093",
    "title": "The Stubble Field",
    "artist": "Henry Golden Dearth",
    "date_label": "c. 1909",
    "medium": "oil on canvas",
    "dimensions": "Unframed: 81 x 115.5 cm (31 7/8 x 45 1/2 in.)",
    "credit_line": "Gift of George E. Gage and Frederic S. Porter",
    "accession_number": "1924.198",
    "image_url": "/art/catalog/cleveland-106093.jpg",
    "source_url": "https://clevelandart.org/art/1924.198",
    "image_width": 800,
    "image_height": 561
  },
  {
    "work_key": "cleveland:83462",
    "provider": "cleveland",
    "provider_work_id": "83462",
    "title": "Corn Fields",
    "artist": "Félix Vallotton",
    "date_label": "1900",
    "medium": "oil on board",
    "dimensions": "Unframed: 26.2 x 46.2 cm (10 5/16 x 18 3/16 in.)",
    "credit_line": "Nancy F. and Joseph P. Keithley Collection Gift",
    "accession_number": "2020.115",
    "image_url": "/art/catalog/cleveland-83462.jpg",
    "source_url": "https://clevelandart.org/art/2020.115",
    "image_width": 800,
    "image_height": 454
  },
  {
    "work_key": "cleveland:146752",
    "provider": "cleveland",
    "provider_work_id": "146752",
    "title": "Return from the Fields",
    "artist": "Jean-François Millet",
    "date_label": "c. 1846–47",
    "medium": "oil on fabric",
    "dimensions": "Framed: 68 x 60 x 10 cm (26 3/4 x 23 5/8 x 3 15/16 in.); Unframed: 46.2 x 37.8 cm (18 3/16 x 14 7/8 in.)",
    "credit_line": "Mr. and Mrs. William H. Marlatt Fund",
    "accession_number": "1972.19",
    "image_url": "/art/catalog/cleveland-146752.jpg",
    "source_url": "https://clevelandart.org/art/1972.19",
    "image_width": 656,
    "image_height": 800
  },
  {
    "work_key": "cleveland:132015",
    "provider": "cleveland",
    "provider_work_id": "132015",
    "title": "The Poet Lin Bu Wandering in the Moonlight",
    "artist": "Du Jin",
    "date_label": "late 1400s",
    "medium": "Hanging scroll; ink and color on paper",
    "dimensions": "Image: 156.4 x 72.4 cm (61 9/16 x 28 1/2 in.); Overall with knobs: 286.4 x 99 cm (112 3/4 x 39 in.)",
    "credit_line": "John L. Severance Fund",
    "accession_number": "1954.582",
    "image_url": "/art/catalog/cleveland-132015.jpg",
    "source_url": "https://clevelandart.org/art/1954.582",
    "image_width": 378,
    "image_height": 800
  },
  {
    "work_key": "cleveland:155097",
    "provider": "cleveland",
    "provider_work_id": "155097",
    "title": "Boating in Moonlight",
    "artist": "Autor no identificado",
    "date_label": "1600s",
    "medium": "album leaf; ink on silk",
    "dimensions": "Image: 30 x 26.3 cm (11 13/16 x 10 3/8 in.); Overall: 34.9 x 30.6 cm (13 3/4 x 12 1/16 in.)",
    "credit_line": "John L. Severance Fund",
    "accession_number": "1989.87",
    "image_url": "/art/catalog/cleveland-155097.jpg",
    "source_url": "https://clevelandart.org/art/1989.87",
    "image_width": 701,
    "image_height": 800
  },
  {
    "work_key": "cleveland:147906",
    "provider": "cleveland",
    "provider_work_id": "147906",
    "title": "A Prunus in the Moonlight",
    "artist": "Wang Mian",
    "date_label": "1300s",
    "medium": "Hanging scroll; ink on silk",
    "dimensions": "Painting: 164.6 x 94.6 cm (64 13/16 x 37 1/4 in.); Overall with knobs: 260.6 x 126.3 cm (102 5/8 x 49 3/4 in.)",
    "credit_line": "Leonard C. Hanna Jr. Fund",
    "accession_number": "1974.26",
    "image_url": "/art/catalog/cleveland-147906.jpg",
    "source_url": "https://clevelandart.org/art/1974.26",
    "image_width": 466,
    "image_height": 800
  },
  {
    "work_key": "cleveland:153729",
    "provider": "cleveland",
    "provider_work_id": "153729",
    "title": "Mountain Landscape in Moonlight",
    "artist": "Autor no identificado",
    "date_label": "1200s",
    "medium": "hanging scroll; ink on silk",
    "dimensions": "Image: 54.3 x 36 cm (21 3/8 x 14 3/16 in.); Overall: 139.6 x 41.4 cm (54 15/16 x 16 5/16 in.)",
    "credit_line": "Mr. and Mrs. William H. Marlatt Fund",
    "accession_number": "1987.37",
    "image_url": "/art/catalog/cleveland-153729.jpg",
    "source_url": "https://clevelandart.org/art/1987.37",
    "image_width": 514,
    "image_height": 800
  },
  {
    "work_key": "met:441933",
    "provider": "met",
    "provider_work_id": "441933",
    "title": "Moonlight, Strandgade 30",
    "artist": "Vilhelm Hammershøi",
    "date_label": "1900–1906",
    "medium": "Oil on canvas",
    "dimensions": "16 1/8 x 20 1/8 in. (41 x 51.1 cm)",
    "credit_line": "Purchase, European Paintings Funds, and Annette de la Renta Gift, 2012",
    "accession_number": "2012.203",
    "image_url": "/art/catalog/met-441933.jpg",
    "source_url": "https://www.metmuseum.org/art/collection/search/441933",
    "image_width": 600,
    "image_height": 479
  },
  {
    "work_key": "met:788905",
    "provider": "met",
    "provider_work_id": "788905",
    "title": "Schloss Milkel in Moonlight",
    "artist": "Carl Gustav Carus",
    "date_label": "ca. 1833–35",
    "medium": "Oil on canvas",
    "dimensions": "11 1/4 × 8 1/2 in. (28.5 × 21.5 cm)",
    "credit_line": "Purchase, Fern and George Wachter Gift, 2018",
    "accession_number": "2018.749",
    "image_url": "/art/catalog/met-788905.jpg",
    "source_url": "https://www.metmuseum.org/art/collection/search/788905",
    "image_width": 499,
    "image_height": 624
  },
  {
    "work_key": "met:437979",
    "provider": "met",
    "provider_work_id": "437979",
    "title": "Ship by Moonlight",
    "artist": "Ivan Konstantinovich Aivazovsky (Hovhannes Aivazian)",
    "date_label": "Sin dato",
    "medium": "Oil on canvas",
    "dimensions": "6 1/4 x 9 1/4 in. (15.9 x 23.5 cm)",
    "credit_line": "Bequest of Mary Jane Dastich, in memory of her husband, General Frank Dastich, 1975",
    "accession_number": "1975.280.2",
    "image_url": "/art/catalog/met-437979.jpg",
    "source_url": "https://www.metmuseum.org/art/collection/search/437979",
    "image_width": 600,
    "image_height": 405
  },
  {
    "work_key": "met:439343",
    "provider": "met",
    "provider_work_id": "439343",
    "title": "Copenhagen Harbor by Moonlight",
    "artist": "Johan Christian Dahl",
    "date_label": "1846",
    "medium": "Oil on canvas",
    "dimensions": "37 3/4 x 60 5/8 in. (95.9 x 154 cm)",
    "credit_line": "Gift of Christen Sveaas, in celebration of the Museum's 150th Anniversary, 2019",
    "accession_number": "2019.167.2",
    "image_url": "/art/catalog/met-439343.jpg",
    "source_url": "https://www.metmuseum.org/art/collection/search/439343",
    "image_width": 599,
    "image_height": 391
  },
  {
    "work_key": "met:441769",
    "provider": "met",
    "provider_work_id": "441769",
    "title": "Virgil's Tomb by Moonlight, with Silius Italicus Declaiming",
    "artist": "Joseph Wright (Wright of Derby)",
    "date_label": "1779",
    "medium": "Oil on canvas",
    "dimensions": "40 x 50 in. (101.6 x 127 cm)",
    "credit_line": "Purchase, Lila Acheson Wallace Gift, Gifts of Mrs. William M. Haupt, Josephine Bay Paul, and Estate of George Quackenbush, in his memory, by exchange, The Morris and Alma Schapiro Fund Gift, and funds from various donors, 2013",
    "accession_number": "2013.155",
    "image_url": "/art/catalog/met-441769.jpg",
    "source_url": "https://www.metmuseum.org/art/collection/search/441769",
    "image_width": 599,
    "image_height": 483
  },
  {
    "work_key": "cleveland:160128",
    "provider": "cleveland",
    "provider_work_id": "160128",
    "title": "Drinking in the Moonlight",
    "artist": "Ma Yuan",
    "date_label": "late 1100s–early 1200s",
    "medium": "Album leaf; ink on silk",
    "dimensions": "Painting: 24.5 x 25 cm (9 5/8 x 9 13/16 in.); Overall: 67.6 x 39.2 cm (26 5/8 x 15 7/16 in.)",
    "credit_line": "Bequest of Mrs. A. Dean Perry",
    "accession_number": "1997.89",
    "image_url": "/art/catalog/cleveland-160128.jpg",
    "source_url": "https://clevelandart.org/art/1997.89",
    "image_width": 800,
    "image_height": 689
  },
  {
    "work_key": "cleveland:164630",
    "provider": "cleveland",
    "provider_work_id": "164630",
    "title": "Night Café",
    "artist": "Louis Marcoussis",
    "date_label": "c. 1923",
    "medium": "oil on canvas",
    "dimensions": "Framed: 87.3 x 105.7 x 7 cm (34 3/8 x 41 5/8 x 2 3/4 in.); Unframed: 70.5 x 88.1 cm (27 3/4 x 34 11/16 in.)",
    "credit_line": "Given in loving memory of W. Chave and Mary Tyler McCracken by their daughters",
    "accession_number": "2006.139",
    "image_url": "/art/catalog/cleveland-164630.jpg",
    "source_url": "https://clevelandart.org/art/2006.139",
    "image_width": 800,
    "image_height": 635
  },
  {
    "work_key": "cleveland:150088",
    "provider": "cleveland",
    "provider_work_id": "150088",
    "title": "A Night Class",
    "artist": "Jehan-Georges Vibert",
    "date_label": "c. 1881",
    "medium": "oil on wood panel",
    "dimensions": "Framed: 97.2 x 82.5 x 12.5 cm (38 1/4 x 32 1/2 x 4 15/16 in.); Unframed: 60.8 x 45.4 cm (23 15/16 x 17 7/8 in.)",
    "credit_line": "Bequest of Noah L. Butkin",
    "accession_number": "1980.292",
    "image_url": "/art/catalog/cleveland-150088.jpg",
    "source_url": "https://clevelandart.org/art/1980.292",
    "image_width": 595,
    "image_height": 800
  },
  {
    "work_key": "met:437088",
    "provider": "met",
    "provider_work_id": "437088",
    "title": "The Serenade",
    "artist": "Frans van Mieris the Elder",
    "date_label": "ca. 1678–80",
    "medium": "Oil on wood",
    "dimensions": "Arched top, 5 3/4 x 4 3/8 in. (14.6 x 11.1 cm)",
    "credit_line": "Bequest of Lillian S. Timken, 1959",
    "accession_number": "60.71.3",
    "image_url": "/art/catalog/met-437088.jpg",
    "source_url": "https://www.metmuseum.org/art/collection/search/437088",
    "image_width": 505,
    "image_height": 624
  },
  {
    "work_key": "met:437190",
    "provider": "met",
    "provider_work_id": "437190",
    "title": "The Farrier",
    "artist": "Aert van der Neer",
    "date_label": "early or mid-1650s",
    "medium": "Oil on wood",
    "dimensions": "19 x 24 1/8 in. (48.3 x 61.3 cm)",
    "credit_line": "Purchase, 1871",
    "accession_number": "71.60",
    "image_url": "/art/catalog/met-437190.jpg",
    "source_url": "https://www.metmuseum.org/art/collection/search/437190",
    "image_width": 600,
    "image_height": 472
  },
  {
    "work_key": "met:437189",
    "provider": "met",
    "provider_work_id": "437189",
    "title": "Interior of a Gothic Church at Night",
    "artist": "Pieter Neeffs the Younger",
    "date_label": "ca. 1660",
    "medium": "Oil on wood",
    "dimensions": "10 x 7 3/4 in. (25.4 x 19.7 cm)",
    "credit_line": "Purchase, 1871",
    "accession_number": "71.50",
    "image_url": "/art/catalog/met-437189.jpg",
    "source_url": "https://www.metmuseum.org/art/collection/search/437189",
    "image_width": 488,
    "image_height": 625
  },
  {
    "work_key": "cleveland:140428",
    "provider": "cleveland",
    "provider_work_id": "140428",
    "title": "Gray and Silver:  A Nocturne",
    "artist": "Walter Greaves",
    "date_label": "c. 1880–1900",
    "medium": "oil on canvas",
    "dimensions": "Framed: 74.9 x 85.1 x 6 cm (29 1/2 x 33 1/2 x 2 3/8 in.); Unframed: 51 x 58.7 cm (20 1/16 x 23 1/8 in.)",
    "credit_line": "Mr. and Mrs. William H. Marlatt Fund",
    "accession_number": "1964.361",
    "image_url": "/art/catalog/cleveland-140428.jpg",
    "source_url": "https://clevelandart.org/art/1964.361",
    "image_width": 800,
    "image_height": 663
  },
  {
    "work_key": "cleveland:170888",
    "provider": "cleveland",
    "provider_work_id": "170888",
    "title": "A Night Scene of Shiva Puja (recto)",
    "artist": "Muhammad Rizavi Hindi",
    "date_label": "c. 1760–70",
    "medium": "Gum tempera and gold on paper",
    "dimensions": "Painting only: 14.5 x 11.1 cm (5 11/16 x 4 3/8 in.); Page: 28.2 x 24.1 cm (11 1/8 x 9 1/2 in.)",
    "credit_line": "Gift in honor of Madeline Neves Clapp; Gift of Mrs. Henry White Cannon by exchange; Bequest of Louise T. Cooper; Leonard C. Hanna Jr. Fund; From the Catherine and Ralph Benkaim Collection",
    "accession_number": "2013.350.a",
    "image_url": "/art/catalog/cleveland-170888.jpg",
    "source_url": "https://clevelandart.org/art/2013.350.a",
    "image_width": 631,
    "image_height": 800
  },
  {
    "work_key": "cleveland:147411",
    "provider": "cleveland",
    "provider_work_id": "147411",
    "title": "Summer Night",
    "artist": "Maruyama Ōkyo",
    "date_label": "1784",
    "medium": "Six-panel folding screen, ink, gold, and silver on paper",
    "dimensions": "Image: 154 x 362 cm (60 5/8 x 142 1/2 in.)",
    "credit_line": "Leonard C. Hanna Jr. Fund",
    "accession_number": "1973.156.1",
    "image_url": "/art/catalog/cleveland-147411.jpg",
    "source_url": "https://clevelandart.org/art/1973.156.1",
    "image_width": 800,
    "image_height": 365
  },
  {
    "work_key": "cleveland:156792",
    "provider": "cleveland",
    "provider_work_id": "156792",
    "title": "Night Mooring at Maple Bridge",
    "artist": "Ike Taiga",
    "date_label": "mid- to late 1700s",
    "medium": "hanging scroll; ink and color on paper",
    "dimensions": "Mounted: 210.1 x 53 cm (82 11/16 x 20 7/8 in.); Painting only: 134.9 x 38.4 cm (53 1/8 x 15 1/8 in.)",
    "credit_line": "Bequest of Maud Eells Corning",
    "accession_number": "1992.386",
    "image_url": "/art/catalog/cleveland-156792.jpg",
    "source_url": "https://clevelandart.org/art/1992.386",
    "image_width": 235,
    "image_height": 800
  },
  {
    "work_key": "cleveland:170866",
    "provider": "cleveland",
    "provider_work_id": "170866",
    "title": "A Princess on a Terrace with Attendants at Night (recto)",
    "artist": "Autor no identificado",
    "date_label": "c. 1760",
    "medium": "Gum tempera and gold on paper",
    "dimensions": "Miniature: 25.4 x 19.7 cm (10 x 7 3/4 in.)",
    "credit_line": "Gift in honor of Madeline Neves Clapp; Gift of Mrs. Henry White Cannon by exchange; Bequest of Louise T. Cooper; Leonard C. Hanna Jr. Fund; From the Catherine and Ralph Benkaim Collection",
    "accession_number": "2013.341.a",
    "image_url": "/art/catalog/cleveland-170866.jpg",
    "source_url": "https://clevelandart.org/art/2013.341.a",
    "image_width": 617,
    "image_height": 800
  },
  {
    "work_key": "cleveland:115050",
    "provider": "cleveland",
    "provider_work_id": "115050",
    "title": "Storm Clouds",
    "artist": "John Henry Twachtman",
    "date_label": "1880",
    "medium": "oil on canvas",
    "dimensions": "Unframed: 32 x 52.3 cm (12 5/8 x 20 9/16 in.)",
    "credit_line": "Gift of Mrs. Henry A. Everett for the Dorothy Burnham Everett Memorial Collection",
    "accession_number": "1935.217",
    "image_url": "/art/catalog/cleveland-115050.jpg",
    "source_url": "https://clevelandart.org/art/1935.217",
    "image_width": 800,
    "image_height": 483
  },
  {
    "work_key": "cleveland:143776",
    "provider": "cleveland",
    "provider_work_id": "143776",
    "title": "Clouds and Waves at the Wu Gorge",
    "artist": "Xie Shichen",
    "date_label": "c. 1547–67",
    "medium": "hanging scroll; ink and light color on paper",
    "dimensions": "Painting: 243.1 x 90 cm (95 11/16 x 35 7/16 in.); Overall with knobs: 295.6 x 115 cm (116 3/8 x 45 1/4 in.)",
    "credit_line": "Leonard C. Hanna Jr. Fund",
    "accession_number": "1968.213",
    "image_url": "/art/catalog/cleveland-143776.jpg",
    "source_url": "https://clevelandart.org/art/1968.213",
    "image_width": 302,
    "image_height": 800
  },
  {
    "work_key": "cleveland:145987",
    "provider": "cleveland",
    "provider_work_id": "145987",
    "title": "Clouds Visiting a Mountain Retreat",
    "artist": "Tao Hong",
    "date_label": "1633",
    "medium": "Hanging scroll; ink on silk",
    "dimensions": "Painting: 176.4 x 101 cm (69 7/16 x 39 3/4 in.); Overall with knobs: 290 x 121.3 cm (114 3/16 x 47 3/4 in.)",
    "credit_line": "Andrew R. and Martha Holden Jennings Fund",
    "accession_number": "1971.19",
    "image_url": "/art/catalog/cleveland-145987.jpg",
    "source_url": "https://clevelandart.org/art/1971.19",
    "image_width": 474,
    "image_height": 800
  },
  {
    "work_key": "cleveland:140452",
    "provider": "cleveland",
    "provider_work_id": "140452",
    "title": "The Thousand Acres of Clouds, from Twelve Views of Tiger Hill, Suzhou",
    "artist": "Shen Zhou",
    "date_label": "after 1490",
    "medium": "Album leaf; ink on paper or ink and slight color on paper",
    "dimensions": "Image: 30.8 x 42.2 cm (12 1/8 x 16 5/8 in.); Overall: 36.5 x 49.9 cm (14 3/8 x 19 5/8 in.)",
    "credit_line": "Leonard C. Hanna Jr. Fund",
    "accession_number": "1964.371.9",
    "image_url": "/art/catalog/cleveland-140452.jpg",
    "source_url": "https://clevelandart.org/art/1964.371.9",
    "image_width": 800,
    "image_height": 591
  },
  {
    "work_key": "met:441755",
    "provider": "met",
    "provider_work_id": "441755",
    "title": "Landscape Study with Clouds",
    "artist": "Emile Loubon",
    "date_label": "ca. 1829–31",
    "medium": "Oil on cardboard",
    "dimensions": "5 7/8 x 9 1/16 in. (15 x 23 cm)",
    "credit_line": "Catharine Lorillard Wolfe Collection, Wolfe Fund, 2011",
    "accession_number": "2011.597",
    "image_url": "/art/catalog/met-441755.jpg",
    "source_url": "https://www.metmuseum.org/art/collection/search/441755",
    "image_width": 599,
    "image_height": 395
  },
  {
    "work_key": "met:438642",
    "provider": "met",
    "provider_work_id": "438642",
    "title": "Cloud Study (Early Evening)",
    "artist": "Simon Denis",
    "date_label": "ca. 1786–1806",
    "medium": "Oil on paper",
    "dimensions": "8 7/8 x 10 1/8 in. (22.5 x 25.7 cm)",
    "credit_line": "The Whitney Collection, Gift of Wheelock Whitney III, and Purchase, Gift of Mr. and Mrs. Charles S. McVeigh, by exchange, 2003",
    "accession_number": "2003.42.18",
    "image_url": "/art/catalog/met-438642.jpg",
    "source_url": "https://www.metmuseum.org/art/collection/search/438642",
    "image_width": 600,
    "image_height": 531
  },
  {
    "work_key": "met:438643",
    "provider": "met",
    "provider_work_id": "438643",
    "title": "Cloud Study (Distant Storm)",
    "artist": "Simon Denis",
    "date_label": "ca. 1786–1806",
    "medium": "Oil on paper",
    "dimensions": "7 1/2 x 9 7/8 in. (19.1 x 25.1 cm)",
    "credit_line": "The Whitney Collection, Gift of Wheelock Whitney III, and Purchase, Gift of Mr. and Mrs. Charles S. McVeigh, by exchange, 2003",
    "accession_number": "2003.42.19",
    "image_url": "/art/catalog/met-438643.jpg",
    "source_url": "https://www.metmuseum.org/art/collection/search/438643",
    "image_width": 600,
    "image_height": 457
  },
  {
    "work_key": "cleveland:136950",
    "provider": "cleveland",
    "provider_work_id": "136950",
    "title": "Scholar Reclining and Watching Rising Clouds, Poem by Wang Wei",
    "artist": "Ma Lin",
    "date_label": "c. 1256",
    "medium": "Album leaf; ink on silk",
    "dimensions": "Image: 25.1 x 25.3 cm (9 7/8 x 9 15/16 in.); with mat: 33.3 x 40.5 cm (13 1/8 x 15 15/16 in.)",
    "credit_line": "John L. Severance Fund",
    "accession_number": "1961.421.1",
    "image_url": "/art/catalog/cleveland-136950.jpg",
    "source_url": "https://clevelandart.org/art/1961.421.1",
    "image_width": 800,
    "image_height": 664
  },
  {
    "work_key": "cleveland:84371",
    "provider": "cleveland",
    "provider_work_id": "84371",
    "title": "The Pink Cloud",
    "artist": "Henri-Edmond Cross",
    "date_label": "c. 1896",
    "medium": "oil on canvas",
    "dimensions": "Unframed: 54.6 x 61 cm (21 1/2 x 24 in.); Framed: 78.9 x 86 x 8.9 cm (31 1/16 x 33 7/8 x 3 1/2 in.)",
    "credit_line": "Nancy F. and Joseph P. Keithley Collection Gift",
    "accession_number": "2020.106",
    "image_url": "/art/catalog/cleveland-84371.jpg",
    "source_url": "https://clevelandart.org/art/2020.106",
    "image_width": 800,
    "image_height": 711
  },
  {
    "work_key": "cleveland:122644",
    "provider": "cleveland",
    "provider_work_id": "122644",
    "title": "Fleecy Clouds",
    "artist": "George Inness",
    "date_label": "1881",
    "medium": "oil on canvas",
    "dimensions": "Unframed: 25.5 x 51 cm (10 1/16 x 20 1/16 in.)",
    "credit_line": "Gift of Mrs. S. Prentiss Baldwin",
    "accession_number": "1942.889",
    "image_url": "/art/catalog/cleveland-122644.jpg",
    "source_url": "https://clevelandart.org/art/1942.889",
    "image_width": 800,
    "image_height": 398
  }
]$frame_seed$::jsonb)
as x(work_key text, provider text, provider_work_id text, title text, artist text,
 date_label text, medium text, dimensions text, credit_line text, accession_number text,
 image_url text, source_url text, image_width integer, image_height integer);

alter table public.exhibitions drop constraint exhibitions_style_check;
alter table public.exhibitions add constraint exhibitions_style_check check (style in ('terracotta','personal'));
alter table public.exhibitions add column studio_revision integer not null default 0 check (studio_revision >= 0);
alter table public.rooms drop constraint rooms_style_check;
alter table public.rooms add constraint rooms_style_check check (style in ('terracotta','personal'));
alter table public.exhibition_artworks drop constraint exhibition_artworks_provider_check;
alter table public.exhibition_artworks add constraint exhibition_artworks_provider_check check (provider in ('met','artic','cleveland'));
alter table public.exhibition_artworks drop constraint exhibition_artworks_image_url_check;
alter table public.exhibition_artworks add constraint exhibition_artworks_image_url_check
  check (image_url ~ '^https://' or image_url ~ '^/art/(art-[0-9]+|catalog/(met|cleveland)-[0-9]+)[.]jpg$');

-- Prevent all client-side direct mutations: even the owner must use the bounded RPC.
revoke insert, update, delete, truncate, references, trigger on table
  public.exhibitions, public.rooms, public.exhibition_artworks, public.exhibition_snapshots
from public, anon, authenticated;
revoke execute on function public.frame_publish_exhibition(uuid), public.frame_reopen_exhibition(uuid)
from public, anon, authenticated;

create or replace function public.frame_get_personal_gallery()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_owner uuid := (select auth.uid());
  v_result jsonb;
begin
  if v_owner is null then raise exception 'frame: authentication required' using errcode='28000'; end if;
  select jsonb_build_object('title', e.title, 'galleryIdentity', e.id::text,
    'revision', e.studio_revision, 'workKeys', coalesce((
      select jsonb_agg(a.provider || ':' || a.provider_work_id order by a.position, a.id)
      from public.exhibition_artworks a where a.exhibition_id = e.id
    ), '[]'::jsonb))
  into v_result
  from public.exhibitions e
  where e.owner_id=v_owner and e.slug='personal' and e.style='personal' and e.status='draft' and e.published_at is null;
  return v_result;
end;
$$;

create or replace function public.frame_save_personal_gallery(
  p_title text, p_artwork_keys text[], p_expected_revision integer
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_owner uuid := (select auth.uid());
  v_exhibition uuid;
  v_room uuid;
  v_revision integer;
  v_count integer;
begin
  if v_owner is null then raise exception 'frame: authentication required' using errcode='28000'; end if;
  if p_title is null or char_length(btrim(p_title)) not between 1 and 80
    or p_title ~ '[[:cntrl:]<>]' or p_expected_revision is null or p_expected_revision < 0
    or p_artwork_keys is null or coalesce(array_ndims(p_artwork_keys),1) <> 1
    or cardinality(p_artwork_keys) > 12
  then raise exception 'frame: invalid draft' using errcode='22023'; end if;
  select count(distinct k) into v_count from unnest(p_artwork_keys) as t(k);
  if v_count <> cardinality(p_artwork_keys) or exists(
    select 1 from unnest(p_artwork_keys) as t(k)
    left join frame_private.catalog_works c on c.work_key=t.k where c.work_key is null
  ) then raise exception 'frame: invalid, duplicate or unknown artwork' using errcode='22023'; end if;
  if p_expected_revision=0 then
    insert into public.exhibitions(owner_id,slug,title,style,studio_revision)
    values(v_owner,'personal',btrim(p_title),'personal',1)
    on conflict(owner_id,slug) do nothing returning id into v_exhibition;
    if not found then raise exception 'frame: stale draft revision' using errcode='40001'; end if;
    insert into public.rooms(exhibition_id,position,name,style)
    values(v_exhibition,0,'Galería personal','personal') returning id into v_room;
  else
    select e.id,e.studio_revision into v_exhibition,v_revision from public.exhibitions e
     where e.owner_id=v_owner and e.slug='personal' and e.style='personal'
      and e.status='draft' and e.published_at is null for update;
    if not found or v_revision <> p_expected_revision
      then raise exception 'frame: stale draft revision' using errcode='40001'; end if;
    select r.id into strict v_room from public.rooms r where r.exhibition_id=v_exhibition;
    update public.exhibitions set title=btrim(p_title),studio_revision=studio_revision+1
    where id=v_exhibition;
    delete from public.exhibition_artworks a where a.exhibition_id=v_exhibition;
  end if;
  insert into public.exhibition_artworks(exhibition_id,room_id,position,provider,provider_work_id,
    title,artist,date_label,medium,dimensions,credit_line,accession_number,image_url,source_url,
    image_width,image_height,public_domain)
  select v_exhibition,v_room,(k.ord-1)::integer,c.provider,c.provider_work_id,
    c.title,c.artist,c.date_label,c.medium,c.dimensions,c.credit_line,c.accession_number,
    c.image_url,c.source_url,c.image_width,c.image_height,true
  from unnest(p_artwork_keys) with ordinality as k(key,ord)
    join frame_private.catalog_works c on c.work_key=k.key order by k.ord;
  return public.frame_get_personal_gallery();
end;
$$;
revoke all on function public.frame_get_personal_gallery() from public,anon,authenticated;
revoke all on function public.frame_save_personal_gallery(text,text[],integer) from public,anon,authenticated;
grant execute on function public.frame_get_personal_gallery() to authenticated;
grant execute on function public.frame_save_personal_gallery(text,text[],integer) to authenticated;
commit;
