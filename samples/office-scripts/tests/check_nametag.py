import unittest
from helper import run
from nametag import build


class Test(unittest.TestCase):
    def test_pages(self):
        html = build([f"학생{i}" for i in range(11)], "우리 반")
        self.assertEqual(html.count('<div class="tag">'), 11); self.assertEqual(html.count('<section class="page">'), 2)
        self.assertIn("우리 반", html); self.assertIn("@media print", html); self.assertIn('lang="ko"', html)

    def test_safe(self):
        html = build(["<b>가&나</b>"], "<i>")
        self.assertIn("&lt;b&gt;가&amp;나&lt;/b&gt;", html); self.assertNotIn("<b>가", html); self.assertNotIn("<i>", html)

    def test_file(self):
        code, out, _, text = run("nametag", "old.csv", out="r.html")
        self.assertEqual(code, 0); self.assertIn("저장했어요", out); self.assertEqual(text.count('<div class="tag">'), 2); self.assertIn("가람", text)

    def test_missing(self):
        code, _, err, _ = run("nametag", "none.csv", out="r.html")
        self.assertEqual(code, 1); self.assertIn("파일이 없어요", err)


unittest.main()
