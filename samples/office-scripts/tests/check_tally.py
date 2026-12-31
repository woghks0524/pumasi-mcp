import unittest
from helper import run
from tally import count


class Test(unittest.TestCase):
    def test_count(self):
        rows = [{"q": x} for x in ["나", "가", "나", "", "가", "다"]]
        self.assertEqual([tuple(x) for x in count(rows, "q")], [("가", 2, 33.3), ("나", 2, 33.3), ("다", 1, 16.7), ("응답 없음", 1, 16.7)])

    def test_empty(self):
        self.assertEqual(list(count([], "q")), [])

    def test_file(self):
        code, out, _, text = run("tally", "survey.csv", out="r.csv")
        self.assertEqual(code, 0); self.assertIn("저장했어요", out); self.assertTrue(text.startswith("\ufeff질문,답,수,백분율"))
        self.assertIn("좋아하는 과목,체육,2,66.7", text); self.assertIn("쉬는 시간,응답 없음,1,33.3", text); self.assertNotIn("번호,", text)

    def test_missing(self):
        code, _, err, _ = run("tally", "none.csv", out="r.csv")
        self.assertEqual(code, 1); self.assertIn("파일이 없어요", err)


unittest.main()
