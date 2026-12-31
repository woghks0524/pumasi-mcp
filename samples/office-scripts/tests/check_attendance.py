import unittest
from helper import run
from attendance import summarize
row = lambda n, s: {"이름": n, "날짜": "2027-03-02", "상태": s}


class Test(unittest.TestCase):
    def test_count(self):
        self.assertEqual(summarize([row("나", "출석"), row("가", "지각"), row("나", "출석"), row("나", "결석")]), [{"이름": "나", "출석": 2, "지각": 0, "조퇴": 0, "결석": 1}, {"이름": "가", "출석": 0, "지각": 1, "조퇴": 0, "결석": 0}])

    def test_unknown(self):
        with self.assertRaisesRegex(ValueError, "몰라요"):
            summarize([row("가", "몰라요")])

    def test_file(self):
        code, out, _, text = run("attendance", "attendance.csv", out="r.csv")
        self.assertEqual(code, 0); self.assertIn("저장했어요", out); self.assertTrue(text.startswith("\ufeff이름,출석,지각,조퇴,결석")); self.assertIn("가람,1,0,0,1", text)

    def test_missing(self):
        code, _, err, _ = run("attendance", "none.csv", out="r.csv")
        self.assertEqual(code, 1); self.assertIn("파일이 없어요", err)


unittest.main()
