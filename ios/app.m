#import <UIKit/UIKit.h>
#import <WebKit/WebKit.h>
@interface WPApp:UIResponder <UIApplicationDelegate,WKScriptMessageHandler,UIDocumentPickerDelegate,WKNavigationDelegate> {
 UIViewController *vc;
 WKWebView *web; NSOutputStream *file; id path;
}
@property(nonatomic,strong) UIWindow *window;
@end
@implementation WPApp
-(BOOL)application:(id)app didFinishLaunchingWithOptions:(id)opts{
 CGRect r=[[UIScreen mainScreen] bounds];
 self.window=[[UIWindow alloc]initWithFrame:r];
 vc=[UIViewController new];
 WKWebViewConfiguration *cfg=[WKWebViewConfiguration new];
 [[cfg userContentController]addScriptMessageHandler:self name:@"save"];
 web=[[WKWebView alloc]initWithFrame:r configuration:cfg];
 web.navigationDelegate=self;[vc setView:web];[self.window setRootViewController:vc];[self.window makeKeyAndVisible];
 id base=[NSURL fileURLWithPath:[[NSBundle mainBundle]bundlePath]];
 [web loadFileURL:[base URLByAppendingPathComponent:@"index.html"] allowingReadAccessToURL:base];
 return 1;
}
-(void)webViewWebContentProcessDidTerminate:(WKWebView *)view{[self cleanup];[view reload];}
-(void)cleanup{[file close];file=0;if(path)[[NSFileManager defaultManager]removeItemAtPath:path error:0];path=0;}
-(void)userContentController:(id)c didReceiveScriptMessage:(id)msg{
 id obj=[msg body];
 if([obj objectForKey:@"begin"]){
 [self cleanup];
 id name=[[obj objectForKey:@"name"]lastPathComponent];
 if(![name hasSuffix:@".mcworld"]){[web evaluateJavaScript:@"ack(false)" completionHandler:nil];return;}
 path=[NSTemporaryDirectory() stringByAppendingPathComponent:name];
 file=[NSOutputStream outputStreamToFileAtPath:path append:NO];[file open];
 [web evaluateJavaScript:@"ack(true)" completionHandler:0];return;}
 if([obj objectForKey:@"cancel"]){[self cleanup];return;}
 if([obj objectForKey:@"data"]){
 NSData *data=[[NSData alloc]initWithBase64EncodedString:[obj objectForKey:@"data"] options:0];
 NSUInteger offset=0;while(offset<[data length]){
 long n=[file write:[data bytes]+offset maxLength:[data length]-offset];
 if(n<=0)break;offset+=n;}
 [web evaluateJavaScript:(data&&file&&offset==[data length])?@"ack(true)":@"ack(false)" completionHandler:0];return;}
 if(!file||![obj objectForKey:@"finish"])return;
 [file close];file=0;
 UIDocumentPickerViewController *p=[[UIDocumentPickerViewController alloc]initForExportingURLs:@[[NSURL fileURLWithPath:path]] asCopy:YES];
 [p setDelegate:self];[vc presentViewController:p animated:1 completion:0];
}
-(void)documentPicker:(id)p didPickDocumentsAtURLs:(id)urls{[self cleanup];[web evaluateJavaScript:@"done('已导出，可在「文件」中打开')" completionHandler:0];}
-(void)documentPickerWasCancelled:(id)p{[self cleanup];[web evaluateJavaScript:@"done('已取消保存')" completionHandler:0];}
@end
int main(int argc,char **argv){@autoreleasepool{return UIApplicationMain(argc,argv,0,@"WPApp");}}
